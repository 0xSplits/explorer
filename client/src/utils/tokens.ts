import CryptoJS from 'crypto-js'
import {
  chunk,
  compact,
  debounce,
  Dictionary,
  groupBy,
  mapKeys,
  mapValues,
  uniq,
} from 'lodash'
import { usePromise } from 'react-use'
import { PublicClient } from 'viem'

import { asyncForEach } from '.'
import {
  ADDRESS_ZERO,
  MAKER_ERC20_ADDRESS,
  POPULAR_TOKENS,
  WAREHOUSE_NATIVE_TOKEN,
} from '~/constants/addresses'
import { CHAIN_INFO, SupportedChainId } from '~/constants/chains'
import SPLITS_ADDITIONAL_TOKENS from '~/constants/tokenList/SPLITS_ADDITIONAL_TOKEN_LIST.json'
import UNISWAP_TOKENS from '~/constants/tokenList/UNISWAP_DEFAULT_TOKEN_LIST.json'
import { CUSTOM_COLORS, CUSTOM_SYMBOL_OVERRIDES } from '~/constants/tokens'
import { ITokenMetadata, tokensActions } from '~/store/tokensSlice'
import { BackendToken, BackendTokenDict, IAddress, Multichain } from '~/types'
import { fetchTokenData } from '~/utils/account'
import { getAddress } from '~/utils/addresses'
import { getReadErc20Contract } from '~/utils/erc20'
import {
  getReadPublicClient,
  isAlchemyPublicClient,
  retryExponentialBackoff,
} from '~/utils/requests'

import type { AppDispatch } from '~/store/store'

type TokenMap = {
  [chainId: string]: { [address: string]: { symbol: string; decimals: number } }
}

// Combine the uniswap default list and splits additional list into a token map by chain
const TOKENS_MAP: TokenMap = UNISWAP_TOKENS.tokens.reduce((acc, tokenData) => {
  const chainId = tokenData.chainId
  if (!acc[chainId]) acc[chainId] = {}
  acc[chainId][tokenData.address] = {
    symbol: tokenData.symbol,
    decimals: tokenData.decimals,
  }

  return acc
}, {} as TokenMap)
SPLITS_ADDITIONAL_TOKENS.tokens.map((tokenData) => {
  const chainId = tokenData.chainId
  if (!TOKENS_MAP[chainId]) TOKENS_MAP[chainId] = {}
  TOKENS_MAP[chainId][tokenData.address] = {
    symbol: tokenData.symbol,
    decimals: tokenData.decimals,
  }
})

export const getTokenList: (arg0: number, arg1: BackendToken[]) => string[] = (
  chainId,
  tokenWhitelist,
) => {
  const defaultTokens = Object.keys(TOKENS_MAP[chainId] ?? {})
  const whitelistedTokens = tokenWhitelist
    .filter((token) => token.chainId === chainId)
    .map((token) => token.address)

  const allTokens = [...defaultTokens, ...whitelistedTokens]
  return uniq(allTokens.map((token) => getAddress(token)))
}

type TokenData = { symbol: string; decimals: number }

// We use a record to store pending requests (as promises) to avoid duplicate requests
const PENDING_REQUESTS: Record<string, Promise<TokenData> | undefined> = {}

export const getTokenData = async (
  chainId: SupportedChainId,
  address: IAddress,
  publicClient: PublicClient,
): Promise<TokenData> => {
  if (!TOKENS_MAP[chainId]) {
    TOKENS_MAP[chainId] = {}
  }

  if (TOKENS_MAP[chainId][address]) {
    return TOKENS_MAP[chainId][address]
  }

  const requestKey = `${chainId}-${address}`

  if (PENDING_REQUESTS[requestKey]) {
    return PENDING_REQUESTS[requestKey]
  }

  PENDING_REQUESTS[requestKey] = getTokenContractData(
    address,
    chainId,
    publicClient,
  )
    .then((tokenData) => {
      TOKENS_MAP[chainId][address] = tokenData ?? {
        symbol: 'UNKNOWN',
        decimals: 18,
      }
      return TOKENS_MAP[chainId][address]
    })
    .finally(() => {
      delete PENDING_REQUESTS[requestKey]
    })

  return PENDING_REQUESTS[requestKey]
}

type MultichainPendingCalls = { [chainId: number]: Dictionary<boolean> }

const PRICES_REQUEST_LENGTH = 100

export const debouncedPriceLookup = (
  mounted: ReturnType<typeof usePromise>,
  appDispatch: AppDispatch,
  pendingCalls: MultichainPendingCalls,
  onError: (error: Error) => void,
): ReturnType<typeof debounce> =>
  debounce(async () => {
    try {
      const pendingCallGroups = dividePendingCallsIntoChunks(
        pendingCalls,
        PRICES_REQUEST_LENGTH,
      )

      await asyncForEach(pendingCallGroups, async (groupedPendingCalls) => {
        const results = await fetchPrices(mounted, groupedPendingCalls)

        Object.entries(results).forEach(([chainId, tokenPrices]) => {
          appDispatch(
            tokensActions.resolvePricingCall({
              chainId: parseInt(chainId),
              tokenPrices,
            }),
          )
        })
      })
    } catch (e) {
      onError(e)
    }
  }, 250)

const dividePendingCallsIntoChunks = (
  pendingCalls: MultichainPendingCalls,
  size: number,
): MultichainPendingCalls[] => {
  const flatPendingCalls = Object.entries(pendingCalls).flatMap(
    ([chainId, tokens]) => {
      return Object.keys(tokens).map((token) => ({ chainId, token }))
    },
  )

  const chunks = chunk(flatPendingCalls, size)

  return chunks.map(function mapChunkToPendingCalls(chunk) {
    return chunk.reduce<MultichainPendingCalls>(
      (callsObject, { chainId: chainIdAsString, token }) => {
        const chainId = parseInt(chainIdAsString)
        if (!callsObject[chainId]) {
          callsObject[chainId] = {}
        }
        callsObject[chainId][token] = true
        return callsObject
      },
      {},
    )
  })
}

const buildFetchPricesURL = (pendingCalls: MultichainPendingCalls): string => {
  const query = compact(
    Object.entries(pendingCalls).map(([chainId, chainPendingCalls]) => {
      const chainPendingCallKeys = Object.keys(chainPendingCalls)

      if (chainPendingCallKeys.length === 0) {
        return undefined
      }

      const tokenString = chainPendingCallKeys
        .map((token) => getAddress(token))
        .join(',')
      return [chainId, tokenString].join(':')
    }),
  ).join('::')

  const url = new URL(process.env.SERVER_ORIGIN!)
  url.pathname = '/api/public/pricing'
  url.searchParams.append('query', query)
  return url.toString()
}

type TokenPrice = {
  token: string
  price: number
  symbol?: string
  decimals?: number
}

// Prices keyed by checksummed address. The server returns 0 for tokens it
// cannot price and echoes addresses in mixed case.
export const fetchTokenPrices = async (
  chainId: SupportedChainId,
  tokens: IAddress[],
): Promise<Dictionary<number>> => {
  const pricesPerChunk = await Promise.all(
    chunk(tokens, PRICES_REQUEST_LENGTH).map(async (tokenChunk) => {
      const pendingCalls = Object.fromEntries(
        tokenChunk.map((token) => [token, true]),
      )
      const response = await retryExponentialBackoff(
        fetch,
        [buildFetchPricesURL({ [chainId]: pendingCalls })],
        3,
      )
      const { prices }: TokenPricesResponse = await response.json()
      return mapKeys(prices[chainId] ?? {}, (_price, address) =>
        getAddress(address),
      )
    }),
  )
  return Object.assign({}, ...pricesPerChunk)
}

const fetchPrices = async (
  mounted: ReturnType<typeof usePromise>,
  pendingCalls: MultichainPendingCalls,
): Promise<Dictionary<TokenPrice[]>> => {
  const pricingURL = buildFetchPricesURL(pendingCalls)

  const tokenPriceResponse = await mounted(
    retryExponentialBackoff(fetch, [pricingURL], 3),
  )
  if (!tokenPriceResponse.ok) {
    // eslint-disable-next-line no-console
    console.error(
      `Invalid coingecko response: ${tokenPriceResponse.status} - ${tokenPriceResponse.statusText}`,
    )
  }

  const tokenPricesJSON: TokenPricesResponse = await tokenPriceResponse.json()

  const tokenDataPerChain = await Promise.all(
    Object.entries(tokenPricesJSON.prices).map(
      async ([chainIdAsString, tokensObject]) => {
        const chainId = parseInt(chainIdAsString)
        const tokens = Object.keys(tokensObject) as IAddress[]
        const tokenData = await fetchTokenData(tokens, chainId)

        const tokenPrices = tokens.reduce<TokenPrice[]>((acc, token) => {
          const tokenPrice = tokenPricesJSON.prices?.[chainId][token]
          // Include here even if the price is 0. Will get filtered out by
          // shouldDisplayTokenInBalances if it looks like spam
          if (tokenPrice !== undefined)
            acc.push({
              token,
              price: tokenPrice,
              symbol: tokenData[token]?.symbol,
              decimals: tokenData[token]?.decimals,
            })
          return acc
        }, [])

        return { chainId, tokenPrices }
      },
    ),
  )

  return mapValues(
    groupBy(tokenDataPerChain, (chainData) => chainData.chainId),
    (items) => items.flatMap((item) => item.tokenPrices),
  )
}

const getTokenContractData = async (
  address: IAddress,
  chainId: SupportedChainId,
  publicClient: PublicClient,
): Promise<{ symbol: string; decimals: number } | undefined> => {
  // Ignore address zero
  if (address === ADDRESS_ZERO) {
    return {
      symbol: CHAIN_INFO[chainId].nativeCurrency.symbol,
      decimals: CHAIN_INFO[chainId].nativeCurrency.decimals,
    }
  } else if (chainId === 1 && address === MAKER_ERC20_ADDRESS) {
    // Maker contract has no symbol, handle here for better UI
    return {
      symbol: 'MKR',
      decimals: 18,
    }
  }

  const erc20Contract = getReadErc20Contract({ address, publicClient })
  try {
    const [symbol, decimals] = await Promise.all([
      erc20Contract.read.symbol(),
      erc20Contract.read.decimals(),
    ])
    return {
      symbol,
      decimals,
    }
    // eslint-disable-next-line no-empty
  } catch {}
}

export const usingTokenWhitelist = (chainId: SupportedChainId): boolean => {
  const rpcPublicClient = getReadPublicClient(chainId)
  return !isAlchemyPublicClient(rpcPublicClient)
}

export const getPopularTokens = (
  chainId?: SupportedChainId,
): { address: IAddress; chainId: SupportedChainId }[] => {
  return chainId
    ? POPULAR_TOKENS[chainId].map((token) => ({
        address: getAddress(token),
        chainId,
      }))
    : Object.entries(POPULAR_TOKENS)
        .map(([chainId, tokens]) => {
          const parsedChainId = parseInt(chainId) as SupportedChainId
          return tokens.map((token) => ({
            address: getAddress(token),
            chainId: parsedChainId,
          }))
        })
        .flat()
}

type TokenPricesResponse = {
  prices: Record<string, Record<string, number>>
}

const INVALID_TOKEN_SYMBOL_CHARACTERS = ['.', ':', '/']

export const shouldDisplayTokenInBalances = (
  token: string,
  chainId: SupportedChainId,
  tokenMetadata: ITokenMetadata | undefined,
  tokenWhitelist: Multichain<BackendTokenDict>,
  hideZeroValue: boolean = false,
  value?: number,
): boolean => {
  // Anything whitelisted always gets displayed
  if (isWhitelistedToken(token, chainId, tokenWhitelist)) return true

  if (!tokenMetadata || !tokenMetadata.symbol) return false
  if (!tokenMetadata.price) {
    if (tokenMetadata.price === undefined) return false // Still loading
    if (tokenMetadata.price === 0) {
      const isInvalid = INVALID_TOKEN_SYMBOL_CHARACTERS.some((char) =>
        tokenMetadata.symbol.includes(char),
      )
      if (isInvalid) return false
    }
  }

  if (hideZeroValue) {
    // Hide if value is zero or less than 0.01 (rounded)
    if (!value || parseFloat(value.toFixed(2)) < 0.01) return false
  }

  return true
}

export const isWhitelistedToken = (
  token: string,
  chainId: SupportedChainId,
  tokenWhitelist: Multichain<BackendTokenDict>,
): boolean => {
  return tokenWhitelist[chainId]?.[getAddress(token)] ? true : false
}

export const unwrapToken = (token: IAddress): IAddress => {
  if (token.toLowerCase() === WAREHOUSE_NATIVE_TOKEN.toLowerCase())
    return ADDRESS_ZERO
  return token
}

export const wrapToken = (token: IAddress): IAddress => {
  if (token.toLowerCase() === ADDRESS_ZERO)
    return WAREHOUSE_NATIVE_TOKEN.toLowerCase() as IAddress
  return token
}

export const getTokenColor = (symbol: string) => {
  let color = getCustomColor(symbol)
  if (color) return color

  /// note: used CryptoJS instead of Crypto because edge runtime does not support Crypto.
  const hash = CryptoJS.MD5(symbol).toString(CryptoJS.enc.Hex)

  const r = parseInt(hash.substring(0, 8), 16) % 256
  const g = parseInt(hash.substring(8, 16), 16) % 256
  const b = parseInt(hash.substring(16, 24), 16) % 256

  color = `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`

  return color
}

export const getCustomColor = (symbol: string) => {
  if (CUSTOM_COLORS[symbol]) {
    return CUSTOM_COLORS[symbol]
  }
  return undefined
}

export const getCustomSymbolOverride = (symbol: string) => {
  if (CUSTOM_SYMBOL_OVERRIDES[symbol]) {
    return CUSTOM_SYMBOL_OVERRIDES[symbol]
  }
  return undefined
}
