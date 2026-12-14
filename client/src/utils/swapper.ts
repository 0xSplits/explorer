import { UniV3FlashSwapConfig } from '@0xsplits/splits-sdk'
import { swapperAbi, uniV3OracleAbi } from '@0xsplits/splits-sdk/constants/abi'
import { UniversalSwapConfig } from '@0xsplits/splits-sdk/types'
import { mergeWith } from 'lodash'
import { encodeFunctionData, isAddress } from 'viem'

import { ADDRESS_ZERO } from '~/constants/addresses'
import { CHAIN_INFO, SupportedChainId } from '~/constants/chains'
import { PERCENTAGE_SCALE, ZERO } from '~/constants/splits'
import { IAddress, IBalance, IOracle, ISwapBalance, ISwapper } from '~/types'
import { getReadPublicClient } from '~/utils/requests'

export const DEFAULT_SCALED_OFFER_FACTOR = 1
export const DEFAULT_SCALED_OFFER_FACTOR_SAME_TOKEN = 0.1
export const FALLBACK_DEFAULT_SCALED_OFFER_FACTOR = 100
export const SCALED_FACTOR_OPTIONS = [0, 0.1, 1, 2.5]

export const isMutable: (arg0: ISwapper) => boolean = (swapper) =>
  swapper.owner !== ADDRESS_ZERO

export const getSwapperEarnings: (arg0: ISwapper) => IBalance = (swapper) => {
  return mergeWith(
    {},
    getSwapBalancesOutputTotal(swapper.balanceQuoteAmounts),
    getSwapBalancesOutputTotal(swapper.swapBalances),
    (o, s) => (o ?? ZERO) + s,
  )
}

export const getSwapBalancesOutputTotal: (arg0: ISwapBalance) => IBalance = (
  swapBalances,
) => {
  const output: IBalance = {}
  Object.keys(swapBalances).map((swapBalanceId) => {
    const outputToken = getSwapBalanceTokens(swapBalanceId)[1]
    output[outputToken] =
      (output[outputToken] ?? ZERO) + swapBalances[swapBalanceId].outputAmount
  })

  return output
}

export const getQuoteAmounts = async ({
  chainId,
  oracleAddress,
  quoteParams,
}: {
  chainId: SupportedChainId
  oracleAddress: IAddress
  quoteParams: {
    quotePair: {
      base: IAddress
      quote: IAddress
    }
    baseAmount: bigint
  }[]
}): Promise<bigint[]> => {
  // It's possible to fetch all quotes in a single request to the oracle, but if the
  // oracle hits an error for just one pair there is no way to separate that out. So
  // instead we are making a multicall combining each individual quote request. This
  // allows us to easily filter out the failed quotes.
  const publicClient = getReadPublicClient(chainId)

  const multicallResponse = await publicClient.multicall({
    contracts: quoteParams.map((quoteParam) => {
      return {
        address: oracleAddress,
        abi: uniV3OracleAbi,
        functionName: 'getQuoteAmounts',
        args: [
          [
            [
              [quoteParam.quotePair.base, quoteParam.quotePair.quote],
              quoteParam.baseAmount,
              '0x',
            ],
          ],
        ],
      }
    }),
  })

  const quoteAmounts = multicallResponse.map((data) => {
    return data.status === 'success'
      ? (data.result as unknown as bigint[])[0]
      : BigInt(0)
  })

  return quoteAmounts
}

export const encodePath = (tokens: string[], fees: number[]): string => {
  if (tokens.length !== fees.length + 1) {
    throw new Error('token/fee lengths do not match')
  }

  let encoded = '0x'
  fees.map((fee, index) => {
    encoded += tokens[index].slice(2) // Drop 0x
    encoded += getHexFromNumber(fee, 6)
  })
  encoded += tokens[tokens.length - 1].slice(2)

  return encoded.toLowerCase()
}

const getHexFromNumber = (val: number, length: number): string => {
  const hex = val.toString(16)
  if (hex.length > length) throw new Error('Value too large')

  const precedingZeros = '0'.repeat(length - hex.length)

  return precedingZeros + hex
}

export const getSwapBalanceId = (
  inputToken: string,
  outputToken: string,
): string => {
  return `${inputToken}-${outputToken}`
}

export const getSwapBalanceTokens = (swapBalanceId: string): string[] => {
  return swapBalanceId.split('-')
}

type FlashInputAsset = {
  token: string
  amountIn: bigint
  poolFee: number
  amountOutMin: bigint
}

export const getFormattedFlashInputAssets = (
  chainId: SupportedChainId,
  outputToken: string,
  inputAssets: FlashInputAsset[],
): UniV3FlashSwapConfig['inputAssets'] => {
  // Need to use the wrapped native token for the encoded path instead of 0x0
  const outputTokenAddressForEncodedPath =
    outputToken === ADDRESS_ZERO
      ? (CHAIN_INFO[chainId].wrappedNativeTokenAddress ?? '')
      : outputToken

  const flashInputAssets = inputAssets.map((inputAsset) => {
    // Need to use the wrapped native token for the encoded path instead of 0x0
    const inputTokenAddressForEncodedPath =
      inputAsset.token === ADDRESS_ZERO
        ? (CHAIN_INFO[chainId].wrappedNativeTokenAddress ?? '')
        : inputAsset.token

    // SDK expects empty encodedPath if it's same token, no uniswap trade
    if (inputTokenAddressForEncodedPath === outputTokenAddressForEncodedPath)
      return {
        encodedPath: '',
        token: inputAsset.token,
        amountIn: inputAsset.amountIn,
        amountOutMin: inputAsset.amountOutMin,
      }

    return {
      encodedPath: encodePath(
        [inputTokenAddressForEncodedPath, outputTokenAddressForEncodedPath],
        [inputAsset.poolFee],
      ),
      token: inputAsset.token,
      amountIn: inputAsset.amountIn,
      amountOutMin: inputAsset.amountOutMin,
    }
  })

  return flashInputAssets
}

export const getInputAssets = (
  inputAssets: FlashInputAsset[],
): UniversalSwapConfig['inputAssets'] => {
  return inputAssets.map((inputAsset) => {
    return {
      token: inputAsset.token,
      amountIn: inputAsset.amountIn,
    }
  })
}

export const getScaledAmount = (
  swapper: ISwapper,
  inputToken: string,
  outputQuoteAmount: bigint,
): bigint => {
  const pair = `${inputToken}-${swapper.tokenToBeneficiary}`
  const scaledOfferFactor =
    swapper.scaledOfferFactorOverrides[pair]?.scaledOfferFactor ??
    swapper.defaultScaledOfferFactor

  return (outputQuoteAmount * BigInt(scaledOfferFactor)) / PERCENTAGE_SCALE
}

export const getOraclePoolFee = (
  chainId: SupportedChainId,
  swapper: ISwapper,
  inputToken: string,
): number => {
  const wrappedNativeTokenAddress =
    CHAIN_INFO[chainId].wrappedNativeTokenAddress
  if (!wrappedNativeTokenAddress) throw new Error('Unsupported network')
  if (swapper.oracle.type !== 'uniswapV3TWAP') throw new Error('Unknown oracle')

  // Handle eth/weth as both input and output
  if (inputToken === swapper.tokenToBeneficiary) return 0
  if (
    inputToken === ADDRESS_ZERO &&
    swapper.tokenToBeneficiary === wrappedNativeTokenAddress
  )
    return 0
  if (
    inputToken === wrappedNativeTokenAddress &&
    swapper.tokenToBeneficiary === ADDRESS_ZERO
  )
    return 0

  let pairId = getSwapBalanceId(inputToken, swapper.tokenToBeneficiary)

  if (swapper.oracle.pairDetails[pairId])
    return swapper.oracle.pairDetails[pairId].fee

  if (inputToken === ADDRESS_ZERO) {
    pairId = getSwapBalanceId(
      wrappedNativeTokenAddress,
      swapper.tokenToBeneficiary,
    )
    if (swapper.oracle.pairDetails[pairId])
      return swapper.oracle.pairDetails[pairId].fee
  } else if (inputToken === wrappedNativeTokenAddress) {
    pairId = getSwapBalanceId(ADDRESS_ZERO, swapper.tokenToBeneficiary)
    if (swapper.oracle.pairDetails[pairId])
      return swapper.oracle.pairDetails[pairId].fee
  } else if (swapper.tokenToBeneficiary === ADDRESS_ZERO) {
    pairId = getSwapBalanceId(inputToken, wrappedNativeTokenAddress)
    if (swapper.oracle.pairDetails[pairId])
      return swapper.oracle.pairDetails[pairId].fee
  } else if (swapper.tokenToBeneficiary === wrappedNativeTokenAddress) {
    pairId = getSwapBalanceId(inputToken, ADDRESS_ZERO)
    if (swapper.oracle.pairDetails[pairId])
      return swapper.oracle.pairDetails[pairId].fee
  }

  throw new Error(
    `Unsupported token pair. Input - ${inputToken}. Output - ${swapper.tokenToBeneficiary}. Oracle - ${swapper.oracle.address}`,
  )
}

export const getSupportedOracleInputTokens = (
  oracle: IOracle,
  tokenToBeneficiary: string,
  chainId: SupportedChainId,
): string[] => {
  if (oracle.type !== 'uniswapV3TWAP') return []
  if (!isAddress(tokenToBeneficiary)) return []

  const oraclePairs = Object.values(oracle.pairDetails)

  const wrappedNativeTokenAddress =
    CHAIN_INFO[chainId].wrappedNativeTokenAddress
  if (!wrappedNativeTokenAddress) throw new Error('Unsupported network')

  const tokenToBeneficiaryArray = [tokenToBeneficiary]
  if (tokenToBeneficiary === ADDRESS_ZERO)
    tokenToBeneficiaryArray.push(wrappedNativeTokenAddress)
  else if (tokenToBeneficiary === wrappedNativeTokenAddress)
    tokenToBeneficiaryArray.push(ADDRESS_ZERO)

  const supportedInputTokens = oraclePairs
    .filter((pairData) => {
      if (tokenToBeneficiaryArray.includes(pairData.quote)) return true
      if (tokenToBeneficiaryArray.includes(pairData.base)) return true
      return false
    })
    .map((pairData) => {
      if (tokenToBeneficiaryArray.includes(pairData.base)) return pairData.quote
      return pairData.base
    })

  // If ETH or WETH included, add the other
  if (supportedInputTokens.includes(ADDRESS_ZERO)) {
    supportedInputTokens.push(wrappedNativeTokenAddress)
  } else if (supportedInputTokens.includes(wrappedNativeTokenAddress)) {
    supportedInputTokens.push(ADDRESS_ZERO)
  }

  // If output is ETH or WETH, add the other
  if (tokenToBeneficiary === ADDRESS_ZERO) {
    supportedInputTokens.push(wrappedNativeTokenAddress)
  } else if (tokenToBeneficiary === wrappedNativeTokenAddress) {
    supportedInputTokens.push(ADDRESS_ZERO)
  }

  // Remove the output token just in case it's included
  const supportedInputTokensSet = new Set(supportedInputTokens)
  supportedInputTokensSet.delete(tokenToBeneficiary)

  return Array.from(supportedInputTokensSet)
}

export const isSupportedToken = (
  chainId: SupportedChainId,
  token: string,
  swapper: ISwapper,
): boolean => {
  const oracle = swapper.oracle
  if (oracle.type === 'unknown') return false

  if (token === swapper.tokenToBeneficiary) return true

  const supportedInputTokens = getSupportedOracleInputTokens(
    oracle,
    swapper.tokenToBeneficiary,
    chainId,
  )

  return supportedInputTokens.includes(token)
}

export const getEditBeneficiaryBytes = (beneficiary: IAddress): string => {
  const calldata = encodeFunctionData({
    abi: swapperAbi,
    functionName: 'setBeneficiary',
    args: [beneficiary],
  })

  return calldata
}

export const getEditTokenToBeneficiaryBytes = (
  tokenToBeneficiary: IAddress,
): string => {
  const calldata = encodeFunctionData({
    abi: swapperAbi,
    functionName: 'setTokenToBeneficiary',
    args: [tokenToBeneficiary],
  })

  return calldata
}
