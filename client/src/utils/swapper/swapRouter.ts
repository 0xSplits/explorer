import axios, { AxiosError, isAxiosError } from 'axios'
import { Address, Hex, parseUnits } from 'viem'

import { ADDRESS_ZERO } from '~/constants/addresses'
import { CHAIN_INFO, SupportedChainId, SwapType } from '~/constants/chains'
import { getAddress } from '~/utils/addresses'
import { captureException } from '~/utils/errors'
import {
  KYBERSWAP_API,
  KyberSwapSupportedChainIds,
  SWAP_SLIPPAGE_TOLERANCE_PERCENT,
  kyberSwapChainName,
} from '~/utils/swapper/constants'
import { getTradeBytes } from '~/utils/swapper/uniswap'

export type KyberSwapRequestParam = {
  chainId: number
  tokenIn: Address
  tokenOut: Address
  amountIn: string
}

export type KyberSwapResponseData = {
  routeSummary: {
    tokenIn: string
    amountIn: string
    amountInUsd: string
    tokenInMarketPriceAvailable: boolean
    tokenOut: string
    amountOut: string
    amountOutUsd: string
    tokenOutMarketPriceAvailable: boolean
    gas: string
    gasPrice: string
    gasUsd: string
    extraFee: {
      feeAmount: string
      chargeFeeBy: string
      isInBps: false
      feeReceiver: string
    }
    route: {
      pool: string
      tokenIn: string
      tokenOut: string
      limitReturnAmount: string
      swapAmount: string
      amountOut: string
      exchange: string
      poolType: string
      poolExtra: string
      extra: string
    }[][]
  }
  routerAddress: string
}

const KyberSwapHeaders = {
  'x-client-id': 'splits-explorer',
}

// Kyber allows 60 route requests per 10 seconds per client (x-ratelimit-limit
// "60, 10"). Owner swappers with hundreds of tokens exceed that on every load,
// so a 429 waits for the window to reset and retries instead of falling back
// to the uniswap router, whose quote through a thin pool is near zero.
// Kyber's 429 carries no CORS headers, so in the browser axios reports it as
// ERR_NETWORK with no response rather than as a 429.
const KYBERSWAP_MAX_ATTEMPTS = 3
const KYBERSWAP_DEFAULT_RESET_AFTER_S = 10

const isKyberSwapRateLimited = (error: unknown) =>
  isAxiosError(error) &&
  (error.response?.status === 429 || error.code === AxiosError.ERR_NETWORK)

const requestKyberSwap = async <T>(
  request: () => Promise<T>,
  attempt = 1,
): Promise<T> => {
  try {
    return await request()
  } catch (error) {
    if (!isKyberSwapRateLimited(error) || attempt >= KYBERSWAP_MAX_ATTEMPTS)
      throw error
    const resetAfterS =
      Number(error.response?.headers['x-ratelimit-reset-after']) ||
      KYBERSWAP_DEFAULT_RESET_AFTER_S
    await new Promise((resolve) => setTimeout(resolve, resetAfterS * 1000))
    return requestKyberSwap(request, attempt + 1)
  }
}

const getKyberSwapRoute = async (
  params: KyberSwapRequestParam,
): Promise<KyberSwapResponseData> => {
  const targetChain = kyberSwapChainName[params.chainId]
  const targetPath = `/${targetChain}/api/v1/routes`

  const wrappedToken = '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'

  const requestParams = {
    tokenIn: params.tokenIn === ADDRESS_ZERO ? wrappedToken : params.tokenIn,
    tokenOut: params.tokenOut === ADDRESS_ZERO ? wrappedToken : params.tokenOut,
    amountIn: params.amountIn,
    gasInclude: true,
  }

  const url = KYBERSWAP_API + targetPath
  const { data } = await requestKyberSwap(() =>
    axios.get(url, { params: requestParams, headers: KyberSwapHeaders }),
  )
  return data.data as KyberSwapResponseData
}

async function postKyberSwapRoute(
  sender: Address,
  receiver: Address,
  params: KyberSwapRequestParam,
  priceOnly: boolean,
  slippagePercentage: number,
) {
  if (slippagePercentage > 20) {
    captureException(new Error('owner swap slippage is too high'))
    throw new Error('Slippage is too high')
  }

  const targetChain = kyberSwapChainName[params.chainId]
  const targetPath = `/${targetChain}/api/v1/route/build`

  const swapRouteData = await getKyberSwapRoute(params)

  if (priceOnly) {
    return {
      tokenIn: getAddress(swapRouteData.routeSummary.tokenIn),
      amountIn: swapRouteData.routeSummary.amountIn,
      tokenOut: getAddress(swapRouteData.routeSummary.tokenOut),
      amountOut: swapRouteData.routeSummary.amountOut,
      data: '0x' as Hex,
      routerAddress: getAddress(swapRouteData.routerAddress),
      routerType: RouterType.Kyber,
    }
  }

  const routeSummary = swapRouteData.routeSummary

  const requestBody = {
    routeSummary: routeSummary,
    sender,
    recipient: receiver,
    slippageTolerance: slippagePercentage * 100,
  }

  const url = KYBERSWAP_API + targetPath

  const { data } = await requestKyberSwap(() =>
    axios.post(url, requestBody, { headers: KyberSwapHeaders }),
  )
  return {
    ...data.data,
    ...params,
    extraFee: swapRouteData.routeSummary.extraFee,
  } as OwnerSwapRoute
}

export enum RouterType {
  Kyber,
  UniswapUniversal,
  UniswapSwapRouter,
}

export type OwnerSwapRoute = {
  tokenIn: Address
  amountIn: string
  tokenOut: Address
  amountOut: string
  data: Hex
  routerAddress: Address
  routerType: RouterType
}

const getUniswapRoute = async (
  chainId: SupportedChainId,
  receiver: Address,
  outputToken: { address: Address; decimals: number },
  inputToken: {
    address: Address
    decimals: number
    amount: bigint
  },
) => {
  const trade = await getTradeBytes(chainId, receiver, outputToken, inputToken)
  return {
    tokenIn: inputToken.address,
    amountIn: inputToken.amount.toString(),
    tokenOut: outputToken.address,
    amountOut: parseUnits(
      trade.quote.toExact(),
      outputToken.decimals,
    ).toString(),
    routerAddress: trade.methodParameters?.to,
    data: trade.methodParameters?.calldata,
    routerType:
      CHAIN_INFO[chainId].supportedRouter === SwapType.SWAP_ROUTER_02
        ? RouterType.UniswapSwapRouter
        : RouterType.UniswapUniversal,
  } as OwnerSwapRoute
}

const KYBERSWAP_ERROR_CODES = {
  ROUTE_NOT_FOUND: 4008,
}

export const getSwapRoutes = async ({
  chainId,
  sender = ADDRESS_ZERO,
  receiver,
  outputToken,
  inputTokens,
  slippagePercentage = SWAP_SLIPPAGE_TOLERANCE_PERCENT,
  priceOnly = false,
}: {
  chainId: SupportedChainId
  sender?: Address
  receiver: Address
  outputToken: {
    address: Address
    decimals: number
  }
  inputTokens: {
    address: Address
    decimals: number
    amount: bigint
  }[]
  slippagePercentage?: number
  // If we only need the price and don't need the full trade route, can make this quicker
  // and cut down on extra kyberswap calls
  priceOnly?: boolean
}): Promise<OwnerSwapRoute[]> => {
  if (KyberSwapSupportedChainIds.includes(chainId)) {
    const routes = await Promise.all(
      inputTokens.map(async (value) => {
        try {
          const route = await postKyberSwapRoute(
            sender,
            receiver,
            {
              chainId,
              tokenIn: value.address,
              tokenOut: outputToken.address,
              amountIn: value.amount.toString(),
            },
            priceOnly,
            slippagePercentage,
          )
          return {
            ...route,
            routerType: RouterType.Kyber,
          }
        } catch (error) {
          const isKyberswapRouteNotFound =
            isAxiosError(error) &&
            error.response?.status === 400 &&
            error.response?.data.code === KYBERSWAP_ERROR_CODES.ROUTE_NOT_FOUND
          const shouldSkipCapture = isKyberswapRouteNotFound

          if (!shouldSkipCapture) {
            captureException(error)
          }
          return getUniswapRoute(chainId, receiver, outputToken, value)
        }
      }),
    )

    return routes
  } else {
    const tradeBytes = await Promise.all(
      inputTokens.map(async (token) =>
        getUniswapRoute(chainId, receiver, outputToken, token),
      ),
    )
    return tradeBytes
  }
}

export const getCustomSwapRoute = (
  outputTokenAddress: Address,
  inputTokenAddress: Address,
  inputAmount: bigint,
) => {
  return {
    tokenIn: inputTokenAddress,
    amountIn: inputAmount.toString(),
    amountOut: inputAmount.toString(),
    tokenOut: outputTokenAddress,
    data: '0x',
    routerAddress: '0x',
    routerType: RouterType.Kyber,
  } as OwnerSwapRoute
}
