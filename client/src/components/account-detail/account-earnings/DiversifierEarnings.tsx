import React, { useCallback, useEffect, useState } from 'react'

import { getSplitMainAddress } from '@0xsplits/splits-sdk/constants'
import { ArrowDownRightIcon } from '@heroicons/react/20/solid'
import { compact, zip } from 'lodash'
import { CircleAlert, InfoIcon } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import ConfirmationModal from '~/components/ConfirmationModal'
import { ChildSegment, SecondarySegment } from '~/components/Segment'
import SelectableList from '~/components/SelectableList'
import TokenLogo from '~/components/TokenLogo'
import Tooltip from '~/components/Tooltip'
import NumberInput from '~/components/inputs/NumberInput'
import { ADDRESS_ZERO, getSplitsWarehouseAddress } from '~/constants/addresses'
import { ZERO } from '~/constants/splits'
import { useAppDispatch, useAppSelector } from '~/hooks/redux'
import { useEventHandlers } from '~/hooks/useEventHandler'
import { useMulticall } from '~/hooks/useMulticall'
import useParseTokens from '~/hooks/useParseTokens'
import { usePassThroughTokens } from '~/hooks/usePassThroughWalletActions'
import {
  useContractWithdrawFunds,
  useDistributeFunds,
  useWarehouseWithdrawFunds,
  useWithdrawFunds,
} from '~/hooks/useSplitAction'
import {
  getCallsForUniversalSwap,
  useUniversalFlashFunds,
} from '~/hooks/useSwapperActions'
import { useDiversifierOwnerTrade } from '~/hooks/useTemplateAction'
import { useTokenMetadata } from '~/hooks/useTokens'
import {
  fetchPassThroughWalletBalances,
  selectAccount,
  selectAccounts,
  selectIsLoadingAccount,
  selectWeb3Chain,
  selectWeb3ConnectedAddress,
} from '~/store/splitsSlice'
import {
  IAddress,
  IBalance,
  IPassThroughWallet,
  ISplit,
  ISwapper,
} from '~/types'
import { checkForBalance, validateSplit } from '~/utils/account'
import { getAddress } from '~/utils/addresses'
import { displayBigNumber, displayCurrency } from '~/utils/display'
import { getOraclePoolFee } from '~/utils/swapper'
import {
  getDiversifierBalances,
  getDiversifierDistributed,
  getDiversifierEarnings,
  getDiversifierSwapBalancesOutputTotal,
  getDiversifierSwappedInputTokens,
  getDiversifierSwappedTokenTotalInput,
  getDiversifierSwappedTokenTotalOutput,
  getDiversifierTokenTotalInput,
  getDiversifierTokenTotalOutput,
} from '~/utils/templates'
import { sendTrackingData } from '~/utils/tracking'

export const DiversifierEarnings = ({
  passThroughWallet,
  render,
}: {
  passThroughWallet: IPassThroughWallet
  render?: (distributed: IBalance, balances: IBalance) => JSX.Element
}): JSX.Element => {
  const { parseTokensToCurrency } = useParseTokens()

  const chainId = passThroughWallet.chainId

  const split = validateSplit(
    useAppSelector((state) =>
      selectAccount(state, passThroughWallet.passThroughAccount, chainId),
    ),
  )

  if (!split)
    throw new Error(
      `Invalid split on diversifier: ${passThroughWallet.address} - ${passThroughWallet.passThroughAccount}`,
    )

  const recipientAccounts = useAppSelector((state) =>
    selectAccounts(
      state,
      split?.recipients.map(({ address }) => ({ address, chainId })) ?? [],
    ),
  )
  const swappers = recipientAccounts.filter(
    (account) => account?.type === 'swapper',
  ) as ISwapper[]

  const totalEarnings = parseTokensToCurrency(
    getDiversifierEarnings(passThroughWallet, split, swappers),
    chainId,
  )
  const balanceDict = getDiversifierBalances(passThroughWallet, split, swappers)

  const distributedDict = getDiversifierDistributed(
    passThroughWallet,
    split,
    swappers,
  )
  const totalDistributed = parseTokensToCurrency(distributedDict, chainId)

  if (render) return render(distributedDict, balanceDict)

  return (
    <SecondarySegment
      title={'Earnings'}
      count={displayCurrency(totalEarnings)}
      body={
        <div className="space-y-6">
          {checkForBalance(balanceDict) || checkForBalance(distributedDict) ? (
            <>
              {checkForBalance(balanceDict) && (
                <DiversifierBalances
                  passThroughWallet={passThroughWallet}
                  split={split}
                  swappers={swappers}
                />
              )}
              {checkForBalance(distributedDict) && (
                <ChildSegment
                  title={'Swapped'}
                  tooltip={
                    'These have been swapped and transferred to the beneficiary'
                  }
                  count={displayCurrency(totalDistributed)}
                  body={
                    <div className="divide-y divide-dotted divide-gray-200 dark:divide-gray-700">
                      {getDiversifierSwappedInputTokens(
                        passThroughWallet,
                        split,
                      ).map((token, index) => {
                        const inputAmount =
                          getDiversifierSwappedTokenTotalInput(
                            token,
                            passThroughWallet,
                            split,
                          )
                        const outputs = getDiversifierSwappedTokenTotalOutput(
                          token,
                          passThroughWallet,
                          split,
                          swappers,
                        )
                        return (
                          <div
                            key={`swap-distribution-${index}`}
                            className={`flex flex-col py-2 text-xs`}
                          >
                            <div
                              className={`group flex w-full items-start justify-between py-2 text-left transition`}
                            >
                              <div className={'flex items-center space-x-2.5'}>
                                <DiversifierSwapTokenBalanceDisplay
                                  isSelected={false}
                                  inputToken={token}
                                  inputAmount={inputAmount}
                                />
                              </div>
                              <div>
                                {displayCurrency(
                                  parseTokensToCurrency(outputs, chainId),
                                )}
                              </div>
                            </div>
                            <DiversifierSwapTokenBalanceOutputs
                              isSelected={false}
                              outputs={outputs}
                            />
                          </div>
                        )
                      })}
                    </div>
                  }
                />
              )}
            </>
          ) : (
            <div className="space-y-3">
              <div className="rounded-sm bg-gray-50 p-3 text-xs leading-relaxed dark:bg-gray-800">
                This Diversifier&apos;s earnings will show up here once funds
                have been received.
              </div>
            </div>
          )}
        </div>
      }
    />
  )
}

const DiversifierBalances = ({
  passThroughWallet,
  split,
  swappers,
}: {
  passThroughWallet: IPassThroughWallet
  split: ISplit
  swappers: ISwapper[]
}): JSX.Element => {
  const chain = useAppSelector(selectWeb3Chain)
  const chainId = passThroughWallet.chainId
  const appDispatch = useAppDispatch()
  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const { parseTokensToCurrency } = useParseTokens()

  const { control, watch, reset } = useForm({
    mode: 'onChange',
    defaultValues: {
      slippage: 0.5,
    },
  })

  const slippage = watch('slippage')

  const isLoadingAccount = useAppSelector((state) =>
    selectIsLoadingAccount(
      state,
      passThroughWallet.address,
      passThroughWallet.chainId,
    ),
  )

  const account = useAppSelector((state) =>
    selectAccount(state, passThroughWallet.address, passThroughWallet.chainId),
  )

  const [confirmingSwap, setConfirmingSwap] = useState(false)
  const [swapTokenIds, setSwapTokenIds] = useState<IAddress[]>([])

  const totalBalances = parseTokensToCurrency(
    getDiversifierSwapBalancesOutputTotal(
      passThroughWallet.balanceQuoteAmounts,
    ),
    chainId,
  )

  const isOwner =
    !!connectedAddress &&
    connectedAddress !== ADDRESS_ZERO &&
    connectedAddress === passThroughWallet.owner

  // Only want to refetch if owner status changes and no balanceQuoteAmounts are loaded
  useEffect(() => {
    if (chainId && !(account as IPassThroughWallet)?.balanceQuoteAmounts) {
      appDispatch(
        fetchPassThroughWalletBalances({
          address: passThroughWallet.address,
          chainId,
          connectedAddress,
        }),
      )
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOwner])

  const { passThroughTokensCallData } = usePassThroughTokens(
    passThroughWallet.address,
  )
  const { distributeFundsCallData } = useDistributeFunds()
  const {
    withdrawFundsCallData: contractWithdrawFundsCallData,
    withdrawFundsBytes: contractWithdrawFundsBytes,
  } = useContractWithdrawFunds()
  const { withdrawFundsCallData: splitmainWithdrawFundsCallData } =
    useWithdrawFunds()
  const { warehouseWithdrawFundsCallData } = useWarehouseWithdrawFunds()
  const { universalFlashFundsCallData } = useUniversalFlashFunds()
  const { ownerTrade, isProcessing: isProcessingOwnerTrade } =
    useDiversifierOwnerTrade()
  const {
    runMulticall,
    runMulticallGasEstimate,
    isProcessing: isProcessingMulticall,
  } = useMulticall()
  const { handlePassThroughFunds } = useEventHandlers()

  const tooltipText = 'These balances can be swapped for the beneficiaries.'

  const swapFunction = useCallback(
    async (tokenIds: IAddress[]) => {
      if (!chain) throw new Error()

      const {
        splitmain: splitmainWithdrawBytes,
        warehouse: warehouseWithdrawBytesList,
      } = contractWithdrawFundsBytes(passThroughWallet, tokenIds)
      const hasInternalBalances =
        splitmainWithdrawBytes || warehouseWithdrawBytesList

      if (isOwner) {
        const initialCalls = [
          ...(splitmainWithdrawBytes
            ? [
                {
                  to: getSplitMainAddress(chain.id),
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
        ]
        await ownerTrade(
          passThroughWallet,
          split,
          swappers,
          tokenIds,
          initialCalls,
          slippage,
        )
        reset()
      } else {
        const multicallActions = []

        if (hasInternalBalances) {
          const withdrawCalls = await contractWithdrawFundsCallData(
            passThroughWallet,
            tokenIds,
          )
          multicallActions.push(...withdrawCalls)
        }

        const passThrough = await passThroughTokensCallData(tokenIds)
        multicallActions.push(passThrough)

        const splitDistributes = await Promise.all(
          tokenIds.map(async (token) => {
            return await distributeFundsCallData(split.address, token)
          }),
        )
        multicallActions.push(...splitDistributes)

        const recipientWithdraws = (
          await Promise.all(
            split.recipients.map(async (recipient) => {
              if (split.type === 'split')
                return [
                  await splitmainWithdrawFundsCallData(
                    recipient.address,
                    tokenIds,
                  ),
                ]
              else
                return await Promise.all(
                  tokenIds.map((token) =>
                    warehouseWithdrawFundsCallData(recipient.address, token),
                  ),
                )
            }),
          )
        ).flat()
        multicallActions.push(...recipientWithdraws)

        const callsWithInputAssets = await Promise.all(
          swappers.map(async (swapper) => {
            const inputAssets = tokenIds.map((token) => {
              if (swapper.oracle.type !== 'uniswapV3TWAP')
                throw new Error('Cannot swap')

              return {
                token,
                poolFee: getOraclePoolFee(chain.id, swapper, token),
                amountIn:
                  passThroughWallet.balanceQuoteAmounts[token][swapper.address]
                    .inputAmount,
                amountOutMin:
                  passThroughWallet.balanceQuoteAmounts[token][swapper.address]
                    .outputAmount,
              }
            })
            const calls = await getCallsForUniversalSwap(swapper, inputAssets)
            return {
              calls,
              inputAssets,
            }
          }),
        )

        const swapperFlashFunds = compact(
          await Promise.all(
            zip(swappers, callsWithInputAssets).map(
              async ([swapper, callsWithInputAssets]) => {
                if (!swapper || !callsWithInputAssets) return
                return await universalFlashFundsCallData({
                  swapperId: swapper.address,
                  inputAssets: callsWithInputAssets.inputAssets,
                  calls: callsWithInputAssets.calls,
                })
              },
            ),
          ),
        )
        multicallActions.push(...swapperFlashFunds)

        let tradeNotProfitableError = false
        try {
          await runMulticallGasEstimate(multicallActions)
        } catch {
          toast.error('Trade is not profitable right now')
          tradeNotProfitableError = true
        }

        if (!tradeNotProfitableError)
          runMulticall(multicallActions, 'Swap', (events) => {
            // Currently, handlePassThroughFunds will refetch the diversifier data
            // from the block of the event, so don't need to handle each event separately
            handlePassThroughFunds(events ?? [])
          })
      }

      sendTrackingData('clickedDiversifierSwapTokens', {
        passThroughWalletAddress: passThroughWallet.address,
        tokenIds,
      })
    },
    [
      chain,
      contractWithdrawFundsBytes,
      passThroughWallet,
      isOwner,
      ownerTrade,
      split,
      swappers,
      slippage,
      reset,
      passThroughTokensCallData,
      runMulticall,
      universalFlashFundsCallData,
      contractWithdrawFundsCallData,
      distributeFundsCallData,
      splitmainWithdrawFundsCallData,
      warehouseWithdrawFundsCallData,
      runMulticallGasEstimate,
      handlePassThroughFunds,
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
          listItems={Object.keys(passThroughWallet.balanceQuoteAmounts).map(
            (inputToken) => {
              return {
                id: inputToken,
                token: inputToken,
                amount: ZERO,
                outputs: getDiversifierTokenTotalOutput(
                  passThroughWallet,
                  inputToken,
                ),

                leftDisplay: (isSelected: boolean) => {
                  return (
                    <DiversifierSwapTokenBalanceDisplay
                      isSelected={isSelected}
                      inputToken={inputToken}
                      inputAmount={getDiversifierTokenTotalInput(
                        passThroughWallet,
                        inputToken,
                      )}
                    />
                  )
                },
                bottomDisplay: (isSelected: boolean) => {
                  return (
                    <DiversifierSwapTokenBalanceOutputs
                      isSelected={isSelected}
                      outputs={getDiversifierTokenTotalOutput(
                        passThroughWallet,
                        inputToken,
                      )}
                    />
                  )
                },
              }
            },
          )}
          submitOptions={[
            {
              buttonFullText: 'Swap',
              submitActionFn: async (tokenIds) => {
                const formattedTokenIds = tokenIds.map((token) =>
                  getAddress(token),
                )

                if (isOwner) {
                  await swapFunction(formattedTokenIds)
                } else {
                  if (passThroughWallet.paused) {
                    toast.error(
                      'Diversifier is paused, only the owner can swap funds',
                    )
                    return
                  }

                  setSwapTokenIds(formattedTokenIds)
                  setConfirmingSwap(true)
                }
              },
            },
          ]}
          isActionProcessing={
            isProcessingMulticall || isProcessingOwnerTrade || isLoadingAccount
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
          location={'Diversifier'}
        />
      )}
    </>
  )
}

const DiversifierSwapTokenBalanceDisplay = ({
  isSelected = false,
  inputToken,
  inputAmount,
}: {
  isSelected?: boolean
  inputToken: string
  inputAmount: bigint
}): JSX.Element => {
  const inputTokenMetadata = useTokenMetadata(inputToken)

  return (
    <div
      className={`flex flex-col items-start space-y-2 ${
        isSelected ? `font-medium` : ``
      }`}
    >
      <div className="flex items-center space-x-2">
        <TokenLogo tokenMetadata={inputTokenMetadata} size={18} />
        <div>
          {displayBigNumber({
            amount: inputAmount,
            tokenDecimals: inputTokenMetadata?.decimals,
          })}{' '}
          {inputTokenMetadata?.symbol}
        </div>
      </div>
    </div>
  )
}

const DiversifierSwapTokenBalanceOutputs = ({
  isSelected = false,
  outputs,
}: {
  isSelected?: boolean
  outputs: IBalance
}): JSX.Element => {
  return (
    <div
      className={`flex flex-col items-start space-y-2 ${
        isSelected ? `font-medium` : ``
      }`}
    >
      {Object.keys(outputs).map((token, index) => (
        <DiversifierSwapOutputDisplay
          key={`diversifier-balance-swap-output-${index}`}
          token={token}
          amount={outputs[token]}
        />
      ))}
    </div>
  )
}

const DiversifierSwapOutputDisplay = ({
  token,
  amount,
}: {
  token: string
  amount: bigint
}): JSX.Element => {
  const tokenMetadata = useTokenMetadata(token)
  const { parseTokensToCurrency } = useParseTokens()
  const chain = useAppSelector(selectWeb3Chain)

  return (
    <div className="flex w-full items-center justify-between">
      <div className="flex items-center space-x-2">
        <ArrowDownRightIcon className="h-4 w-4 text-gray-400 dark:text-gray-600" />
        <TokenLogo tokenMetadata={tokenMetadata} size={18} />
        <div>
          {displayBigNumber({ amount, tokenDecimals: tokenMetadata?.decimals })}{' '}
          {tokenMetadata?.symbol}
        </div>
      </div>
      <div>
        <div className="text-xs text-gray-500 dark:text-gray-400">
          {tokenMetadata?.price && chain ? (
            displayCurrency(
              parseTokensToCurrency(
                {
                  [token]: amount,
                },
                chain.id,
              ),
            )
          ) : (
            <div className="flex items-center space-x-1">
              <Tooltip content={'Unable to price token'}>
                <CircleAlert className="h-3 w-3 text-gray-400 dark:text-gray-600" />
              </Tooltip>
              <div>$0.00</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
