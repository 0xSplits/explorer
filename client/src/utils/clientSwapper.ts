import { chunk } from 'lodash'
import { formatUnits } from 'viem'

import { SupportedChainId } from '~/constants/chains'
import { MIN_TOKEN_BALANCE, OWNER_SWAP_MIN_VALUE_USD } from '~/constants/splits'
import { IBalance, ISwapBalance, ISwapper } from '~/types'
import { getAddress, isEthOrWrappedEth } from '~/utils/addresses'
import { getReadPublicClient } from '~/utils/requests'
import { getReadSplitsClient } from '~/utils/splitsClient'
import {
  getQuoteAmounts,
  getScaledAmount,
  getSwapBalanceId,
  isSupportedToken,
} from '~/utils/swapper'
import {
  getSwapRoutes,
  getCustomSwapRoute,
  OwnerSwapRoute,
} from '~/utils/swapper/swapRouter'
import { fetchTokenPrices, getTokenData } from '~/utils/tokens'

// Kyber allows 60 route requests per 10 seconds, so a batch stays under one
// window and a rate-limited batch clears on its first retry.
const OWNER_QUOTE_BATCH_SIZE = 50

export const getSwapperQuoteAmounts: (
  arg0: SupportedChainId,
  arg1: ISwapper,
  arg2: IBalance,
  arg3?: boolean,
) => Promise<ISwapBalance> = async (
  chainId,
  swapper,
  swapperBalances,
  isOwner,
) => {
  const splitsClient = getReadSplitsClient(chainId)
  if (!splitsClient.oracle) throw new Error('Invalid chain')

  const quoteParams = Object.keys(swapperBalances)
    .filter((token) => {
      if (!isOwner && !isSupportedToken(chainId, token, swapper)) return false
      return swapperBalances[token] > MIN_TOKEN_BALANCE
    })
    .map((token) => {
      return {
        quotePair: {
          base: getAddress(token),
          quote: swapper.tokenToBeneficiary,
        },
        baseAmount: swapperBalances[token],
      }
    })
  if (quoteParams.length === 0) return {}

  if (isOwner) {
    const readPublicClient = getReadPublicClient(chainId)
    const [outputTokenData, ...tokenData] = await Promise.all(
      [
        getTokenData(chainId, swapper.tokenToBeneficiary, readPublicClient),
      ].concat(
        quoteParams.map((quoteParam) => {
          return getTokenData(
            chainId,
            quoteParam.quotePair.base,
            readPublicClient,
          )
        }),
      ),
    )
    // Without prices every balance gets quoted, as before the filter existed.
    const prices = await fetchTokenPrices(
      chainId,
      quoteParams.map((quoteParam) => quoteParam.quotePair.base),
    ).catch(() => undefined)
    const isWorthQuoting = (
      quoteParam: (typeof quoteParams)[number],
      index: number,
    ) =>
      !prices ||
      parseFloat(
        formatUnits(quoteParam.baseAmount, tokenData[index].decimals),
      ) *
        (prices[quoteParam.quotePair.base] ?? 0) >=
        OWNER_SWAP_MIN_VALUE_USD

    const getTradeRoute = async (
      quoteParam: (typeof quoteParams)[number],
      index: number,
    ) => {
      const isMatchingToken =
        quoteParam.quotePair.base === quoteParam.quotePair.quote
      const isEthAndWeth =
        isEthOrWrappedEth(chainId, quoteParam.quotePair.base) &&
        isEthOrWrappedEth(chainId, swapper.tokenToBeneficiary)

      if (isMatchingToken || isEthAndWeth) {
        return getCustomSwapRoute(
          quoteParam.quotePair.quote,
          quoteParam.quotePair.base,
          quoteParam.baseAmount,
        )
      }

      if (!isWorthQuoting(quoteParam, index)) return undefined

      try {
        const tradeBytes = await getSwapRoutes({
          sender: swapper.address,
          receiver: swapper.beneficiary,
          chainId: swapper.chainId,
          outputToken: {
            address: swapper.tokenToBeneficiary,
            decimals: outputTokenData.decimals,
          },
          inputTokens: [
            {
              address: quoteParam.quotePair.base,
              amount: quoteParam.baseAmount,
              decimals: tokenData[index].decimals,
            },
          ],
          priceOnly: true,
        })
        return tradeBytes[0]
      } catch {
        // For owners we allow trades of non-oracle tokens, meaning there might
        // be a trade without a valid uni pool.
        return undefined
      }
    }
    const tradeRoutes = await chunk(
      quoteParams.map(
        (quoteParam, index) => () => getTradeRoute(quoteParam, index),
      ),
      OWNER_QUOTE_BATCH_SIZE,
    ).reduce<Promise<(OwnerSwapRoute | undefined)[]>>(
      async (previousBatches, batch) => [
        ...(await previousBatches),
        ...(await Promise.all(batch.map((getRoute) => getRoute()))),
      ],
      Promise.resolve([]),
    )

    const quoteAmounts = tradeRoutes.map((tradeRoute) => {
      if (tradeRoute === undefined) return undefined

      return tradeRoute.amountOut
    })

    return quoteParams.reduce((acc, quoteParam, index) => {
      const inputToken = quoteParam.quotePair.base
      const outputToken = quoteParam.quotePair.quote
      const swapBalanceId = getSwapBalanceId(inputToken, outputToken)
      const outputAmount = quoteAmounts[index]

      if (outputAmount !== undefined)
        acc[swapBalanceId] = {
          inputAmount: quoteParam.baseAmount,
          outputAmount: BigInt(outputAmount),
        }
      return acc
    }, {} as ISwapBalance)
  } else {
    const quoteAmounts = await getQuoteAmounts({
      chainId,
      oracleAddress: swapper.oracle.address,
      quoteParams,
    })

    return quoteParams.reduce((acc, quoteParam, index) => {
      const inputToken = quoteParam.quotePair.base
      const outputToken = quoteParam.quotePair.quote
      const swapBalanceId = getSwapBalanceId(inputToken, outputToken)

      acc[swapBalanceId] = {
        inputAmount: quoteParam.baseAmount,
        outputAmount: getScaledAmount(swapper, inputToken, quoteAmounts[index]),
      }

      return acc
    }, {} as ISwapBalance)
  }
}
