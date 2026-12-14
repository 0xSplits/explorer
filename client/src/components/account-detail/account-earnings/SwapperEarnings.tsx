import React, { useCallback, useEffect, useMemo, useState } from 'react'

import { getSplitMainAddress } from '@0xsplits/splits-sdk/constants'
import { ArrowDownRightIcon } from '@heroicons/react/20/solid'
import { InfoIcon } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import ConfirmationModal from '~/components/ConfirmationModal'
import { ChildSegment, SecondarySegment } from '~/components/Segment'
import SelectableList from '~/components/SelectableList'
import TokenLogo from '~/components/TokenLogo'
import Tooltip from '~/components/Tooltip'
import NumberInput from '~/components/inputs/NumberInput'
import { ADDRESS_ZERO, getSplitsWarehouseAddress } from '~/constants/addresses'
import { SupportedChainId } from '~/constants/chains'
import {
  MIN_TOKEN_BALANCE,
  OWNER_SWAP_MIN_VALUE_USD,
  ZERO,
} from '~/constants/splits'
import { useAppDispatch, useAppSelector } from '~/hooks/redux'
import { useEventHandlers } from '~/hooks/useEventHandler'
import { useMulticall } from '~/hooks/useMulticall'
import useParseTokens from '~/hooks/useParseTokens'
import { useContractWithdrawFunds } from '~/hooks/useSplitAction'
import {
  getCallsForUniversalSwap,
  useOwnerTrade,
  useUniversalFlashFunds,
} from '~/hooks/useSwapperActions'
import { useMultiTokenMetadata, useTokenMetadata } from '~/hooks/useTokens'
import {
  fetchSwapperBalances,
  selectAccount,
  selectWeb3ConnectedAddress,
} from '~/store/splitsSlice'
import { IAccount, IBalance, ISwapper } from '~/types'
import { checkForBalance, validateSwapper } from '~/utils/account'
import { getAddress } from '~/utils/addresses'
import { displayBigNumber, displayCurrency } from '~/utils/display'
import {
  getOraclePoolFee,
  getSwapBalanceId,
  getSwapBalancesOutputTotal,
  getSwapBalanceTokens,
  getSwapperEarnings,
} from '~/utils/swapper'
import { sendTrackingData } from '~/utils/tracking'

export const SwapperEarnings = ({
  swapper,
  render,
}: {
  swapper: ISwapper
  render?: (distributed: IBalance, balances: IBalance) => JSX.Element
}): JSX.Element => {
  const { parseTokensToCurrency } = useParseTokens()

  const distributed = getSwapBalancesOutputTotal(swapper.swapBalances)

  const totalEarnings = parseTokensToCurrency(
    getSwapperEarnings(swapper),
    swapper.chainId,
  )
  const totalDistributed = parseTokensToCurrency(distributed, swapper.chainId)

  if (render) return render(distributed, swapper.balances)

  return (
    <SecondarySegment
      title={'Earnings'}
      count={displayCurrency(totalEarnings)}
      body={
        <div className="space-y-6">
          {checkForBalance(swapper.balances) || checkForBalance(distributed) ? (
            <>
              {checkForBalance(swapper.balances) && (
                <SwapperBalances
                  address={swapper.address}
                  chainId={swapper.chainId}
                />
              )}
              {checkForBalance(distributed) && (
                <ChildSegment
                  title={'Swapped'}
                  tooltip={
                    'These have been swapped and transferred to the beneficiary'
                  }
                  count={displayCurrency(totalDistributed)}
                  body={
                    <div className="divide-y divide-dotted divide-gray-200 dark:divide-gray-700">
                      {Object.keys(swapper.swapBalances).map(
                        (swapBalanceId, index) => {
                          const [inputToken, outputToken] =
                            getSwapBalanceTokens(swapBalanceId)

                          return (
                            <SwapDistribution
                              key={`swap-distribution-${index}`}
                              inputToken={inputToken}
                              chainId={swapper.chainId}
                              inputAmount={
                                swapper.swapBalances[swapBalanceId].inputAmount
                              }
                              outputToken={outputToken}
                              outputAmount={
                                swapper.swapBalances[swapBalanceId].outputAmount
                              }
                            />
                          )
                        },
                      )}
                    </div>
                  }
                />
              )}
            </>
          ) : (
            <div className="space-y-3">
              <div className="rounded-sm bg-gray-50 p-3 text-xs leading-relaxed dark:bg-gray-800">
                This Swapper&apos;s earnings will show up here once funds have
                been received.
              </div>
            </div>
          )}
        </div>
      }
    />
  )
}

const SwapperBalances = ({ address, chainId }: IAccount): JSX.Element => {
  const { control, watch, reset } = useForm({
    mode: 'onChange',
    defaultValues: {
      slippage: 0.5,
    },
  })

  const slippage = watch('slippage')

  const appDispatch = useAppDispatch()
  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const swapper = validateSwapper(
    useAppSelector((state) => selectAccount(state, address, chainId)),
  )
  if (!swapper)
    throw new Error(`Invalid address for swapper balances: ${address}`)

  const { parseTokenToCurrency, parseTokensToCurrency } = useParseTokens()

  const [confirmingSwap, setConfirmingSwap] = useState(false)
  const [swapTokenIds, setSwapTokenIds] = useState<string[]>([])

  const totalBalances = parseTokensToCurrency(
    getSwapBalancesOutputTotal(swapper.balanceQuoteAmounts),
    swapper.chainId,
  )
  const isOwner =
    !!connectedAddress &&
    connectedAddress !== ADDRESS_ZERO &&
    connectedAddress === swapper.owner

  // Only want to refetch if owner status changes
  useEffect(() => {
    if (chainId) {
      appDispatch(
        fetchSwapperBalances({
          address,
          chainId,
          connectedAddress,
        }),
      )
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOwner])

  const {
    universalFlashFunds,
    universalFlashFundsGasEstimate,
    universalFlashFundsCallData,
    isProcessing: isProcessingUniversalFlashFunds,
  } = useUniversalFlashFunds()
  const { ownerTrade, isProcessing: isProcessingOwnerTrade } = useOwnerTrade()
  const { withdrawFundsCallData, withdrawFundsBytes } =
    useContractWithdrawFunds()
  const {
    runMulticall,
    runMulticallGasEstimate,
    isProcessing: isProcessingMulticall,
  } = useMulticall()
  const { handleWithdrawal, handleWarehouseWithdrawal, handleFlashFunds } =
    useEventHandlers()

  const tooltipText = `Anyone can swap these balances for the output token to the beneficiary`

  // Loads prices so unquoted spam balances can be hidden by value
  const balanceTokens = useMemo(
    () => Object.keys(swapper.balances),
    [swapper.balances],
  )
  useMultiTokenMetadata(balanceTokens, chainId)

  const unsupportedTokens = balanceTokens.filter((token) => {
    if (!chainId) return false
    if (swapper.balances[token] <= MIN_TOKEN_BALANCE) return false
    if (
      parseTokenToCurrency(token, swapper.balances[token], chainId) <
      OWNER_SWAP_MIN_VALUE_USD
    )
      return false

    const swapBalanceId = getSwapBalanceId(token, swapper.tokenToBeneficiary)
    return !swapper.balanceQuoteAmounts[swapBalanceId]
  })

  const swapFunction = useCallback(
    async (tokenIds: string[]) => {
      const inputAssets = tokenIds.map((token) => {
        if (!isOwner)
          if (swapper.oracle.type !== 'uniswapV3TWAP')
            throw new Error(
              `Cannot swap, unsupported oracle: ${swapper.oracle.address}`,
            )

        const swapBalanceId = getSwapBalanceId(
          token,
          swapper.tokenToBeneficiary,
        )
        const amountOutMin =
          swapper.balanceQuoteAmounts[swapBalanceId].outputAmount

        return {
          token: getAddress(token),
          poolFee: isOwner
            ? 0 // Pool fee does not matter for owner, not used
            : getOraclePoolFee(chainId, swapper, token),
          amountIn: swapper.balances[token],
          amountOutMin,
        }
      })

      const {
        splitmain: splitmainWithdrawBytes,
        warehouse: warehouseWithdrawBytesList,
      } = withdrawFundsBytes(swapper, tokenIds)
      const hasInternalBalances =
        splitmainWithdrawBytes || warehouseWithdrawBytesList

      const notProfitableErrorMessage =
        'Error - trade is not profitable at this time.'
      let tradeNotProfitableError = false
      if (hasInternalBalances) {
        if (isOwner) {
          await ownerTrade(
            swapper,
            inputAssets,
            [
              ...(splitmainWithdrawBytes
                ? [
                    {
                      to: getSplitMainAddress(chainId),
                      value: ZERO,
                      data: splitmainWithdrawBytes,
                    },
                  ]
                : []),
              ...(warehouseWithdrawBytesList
                ? warehouseWithdrawBytesList.map((bytes) => {
                    return {
                      to: getSplitsWarehouseAddress(),
                      value: ZERO,
                      data: bytes,
                    }
                  })
                : []),
            ],
            slippage,
          )
          reset()
        } else {
          const calls = await getCallsForUniversalSwap(
            swapper,
            inputAssets.map((inputAsset) => {
              return {
                token: inputAsset.token,
                poolFee: inputAsset.poolFee,
                amountIn: inputAsset.amountIn - 1n, // minus 1 to account for the warehouse and split main leaving 1 token behind
                amountOutMin: inputAsset.amountOutMin,
              }
            }),
          )
          const withdrawCalls = await withdrawFundsCallData(swapper, tokenIds)
          const flashFundsCall = await universalFlashFundsCallData({
            swapperId: swapper.address,
            inputAssets,
            calls,
          })
          const multicallActions = [...withdrawCalls, flashFundsCall]

          // Transaction could potentially fail if current price is lower
          // than TWAP * scale factor. Try gas estimate first to be more
          // confident trade will go through
          try {
            await runMulticallGasEstimate(multicallActions)
          } catch {
            toast.error(notProfitableErrorMessage)
            tradeNotProfitableError = true
          }

          if (!tradeNotProfitableError)
            runMulticall(multicallActions, 'Swap', (events) => {
              handleWithdrawal(events ?? [])
              handleWarehouseWithdrawal(events ?? [])
              handleFlashFunds(events ?? [])
            })
        }
      } else {
        if (isOwner) {
          await ownerTrade(swapper, inputAssets, undefined, slippage)
          reset()
        } else {
          const calls = await getCallsForUniversalSwap(swapper, inputAssets)
          // Transaction could potentially fail if current price is lower
          // than TWAP * scale factor. Try gas estimate first to be more
          // confident trade will go through

          try {
            await universalFlashFundsGasEstimate({
              swapperId: address,
              inputAssets,
              calls,
            })
          } catch {
            toast.error(notProfitableErrorMessage)
            tradeNotProfitableError = true
          }

          if (!tradeNotProfitableError)
            universalFlashFunds({
              swapperId: address,
              outputToken: swapper.tokenToBeneficiary,
              inputAssets,
              calls,
            })
        }
      }

      sendTrackingData('clickedSwapTokens', {
        swapperAddress: swapper.address,
        tokenIds,
        outputToken: swapper.tokenToBeneficiary,
        tradeNotProfitableError,
      })
    },
    [
      withdrawFundsBytes,
      swapper,
      isOwner,
      chainId,
      ownerTrade,
      slippage,
      reset,
      withdrawFundsCallData,
      universalFlashFundsCallData,
      runMulticall,
      runMulticallGasEstimate,
      handleWithdrawal,
      handleWarehouseWithdrawal,
      handleFlashFunds,
      address,
      universalFlashFunds,
      universalFlashFundsGasEstimate,
    ],
  )

  return (
    <>
      <div className="flex-col items-center justify-between space-y-2 text-sm">
        {isOwner && (
          <div className="flex items-center justify-between space-x-2">
            <div className="flex items-center space-x-2">
              <h2>Swap Slippage:</h2>
              <Tooltip content="Your transaction will revert if the price changes more than the slippage percentage.">
                <InfoIcon className="h-4 w-4 text-gray-300 dark:text-gray-600" />
              </Tooltip>
            </div>
            <div className="w-14">
              <NumberInput
                control={control}
                inputName="slippage"
                placeholder="Enter slippage"
                unit="%"
                unitClassName="p-2"
                className="p-2"
                decimalScale={2}
                minVal={0}
                maxVal={20}
              />
            </div>
          </div>
        )}
        <SelectableList
          title={'Balances'}
          tooltip={tooltipText}
          count={displayCurrency(totalBalances)}
          listItems={Object.keys(swapper.balanceQuoteAmounts)
            .concat(unsupportedTokens)
            .map((swapBalanceId) => {
              // swapBalanceId can be just a token if it's an unsupported token. Kinda hacky
              // but unblocks us for now
              if (unsupportedTokens.includes(swapBalanceId)) {
                return {
                  id: swapBalanceId,
                  token: swapBalanceId,
                  amount: ZERO,

                  leftDisplay: () => {
                    return (
                      <Tooltip
                        content={`This token is not supported by the Swapper's oracle`}
                      >
                        <SwapTokenBalanceDisplay
                          isSelected={false}
                          inputToken={swapBalanceId}
                          inputAmount={swapper.balances[swapBalanceId]}
                          outputToken={swapper.tokenToBeneficiary}
                          outputAmount={ZERO}
                        />
                      </Tooltip>
                    )
                  },
                  isSelectable: false,
                }
              }

              const [inputToken, outputToken] =
                getSwapBalanceTokens(swapBalanceId)
              const inputAmount =
                swapper.balanceQuoteAmounts[swapBalanceId].inputAmount
              const outputAmount =
                swapper.balanceQuoteAmounts[swapBalanceId].outputAmount

              return {
                id: inputToken,
                token: outputToken,
                amount: outputAmount,

                leftDisplay: (isSelected: boolean) => {
                  return (
                    <SwapTokenBalanceDisplay
                      isSelected={isSelected}
                      inputToken={inputToken}
                      inputAmount={inputAmount}
                      outputToken={outputToken}
                      outputAmount={outputAmount}
                    />
                  )
                },
              }
            })}
          submitOptions={[
            {
              buttonFullText: 'Swap',
              submitActionFn: async (tokenIds) => {
                if (isOwner) {
                  await swapFunction(tokenIds)
                } else {
                  if (swapper.paused) {
                    toast.error(
                      'Swapper is paused, only the owner can swap funds',
                    )
                    return
                  }

                  setSwapTokenIds(tokenIds)
                  setConfirmingSwap(true)
                }
              },
            },
          ]}
          isActionProcessing={
            isProcessingMulticall ||
            isProcessingOwnerTrade ||
            isProcessingUniversalFlashFunds
          }
          chainId={chainId}
        />
      </div>
      {confirmingSwap && (
        <ConfirmationModal
          onCancel={() => setConfirmingSwap(false)}
          onConfirm={async () => {
            setConfirmingSwap(false)
            await swapFunction(swapTokenIds)
          }}
          text={
            <div>
              Swap transactions can revert if they are frontrun by bots. Your
              funds are safe, but we recommend using a private RPC node like{' '}
              <a
                href="https://docs.flashbots.net/flashbots-protect/rpc/quick-start/"
                className="text-blue-400 underline"
                target="_blank"
                rel="noreferrer"
              >
                Flashbots
              </a>
              .{' '}
              <a
                href="https://splits.org/help/private-rpc/"
                className="text-blue-400 underline"
                target="_blank"
                rel="noreferrer"
              >
                Learn more.
              </a>
            </div>
          }
          confirmButtonText={'Perform swap'}
          location={'Swapper'}
        />
      )}
    </>
  )
}

const SwapDistribution = ({
  inputToken,
  inputAmount,
  outputToken,
  outputAmount,
  chainId,
}: {
  inputToken: string
  inputAmount: bigint
  outputToken: string
  outputAmount: bigint
  chainId: SupportedChainId
}): JSX.Element => {
  const { parseTokenToCurrency } = useParseTokens()

  return (
    <div
      className={`group flex w-full justify-between py-3 text-left text-xs transition`}
    >
      <SwapTokenBalanceDisplay
        inputToken={inputToken}
        inputAmount={inputAmount}
        outputToken={outputToken}
        outputAmount={outputAmount}
      />
      <div>
        {displayCurrency(
          parseTokenToCurrency(outputToken, outputAmount, chainId),
        )}
      </div>
    </div>
  )
}

const SwapTokenBalanceDisplay = ({
  isSelected = false,
  inputToken,
  inputAmount,
  outputToken,
  outputAmount,
}: {
  isSelected?: boolean
  inputToken: string
  inputAmount: bigint
  outputToken: string
  outputAmount: bigint
}): JSX.Element => {
  const inputTokenMetadata = useTokenMetadata(inputToken)
  const outputTokenMetadata = useTokenMetadata(outputToken)

  return (
    <div className="flex flex-col space-y-2">
      <div className="flex items-center space-x-2">
        <TokenLogo tokenMetadata={inputTokenMetadata} size={18} />
        <div className={`flex items-center ${isSelected ? `font-medium` : ``}`}>
          {displayBigNumber({
            amount: inputAmount,
            tokenDecimals: inputTokenMetadata?.decimals,
          })}{' '}
          {inputTokenMetadata?.symbol}
        </div>
      </div>
      <div className="flex items-center space-x-2">
        <ArrowDownRightIcon className="h-4 w-4 text-gray-400 dark:text-gray-600" />
        <TokenLogo tokenMetadata={outputTokenMetadata} size={18} />
        <div>
          {displayBigNumber({
            amount: outputAmount,
            tokenDecimals: outputTokenMetadata?.decimals,
          })}{' '}
          {outputTokenMetadata?.symbol}
        </div>
      </div>
    </div>
  )
}
