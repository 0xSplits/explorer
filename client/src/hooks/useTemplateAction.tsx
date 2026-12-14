import React, { useCallback, useEffect, useRef, useState } from 'react'

import { getSplitMainAddress } from '@0xsplits/splits-sdk/constants'
import {
  recoupFactoryAbi,
  diversifierFactoryAbi,
} from '@0xsplits/splits-sdk/constants/abi'
import {
  useCreateRecoup as sdkCreateRecoupHook,
  useCreateDiversifier as sdkCreateDiversifierHook,
  usePassThroughWalletExecCalls as sdkExecCallsHook,
} from '@0xsplits/splits-sdk-react'
import { keyBy, round, sumBy } from 'lodash'
import { toast } from 'sonner'
import { decodeEventLog } from 'viem'
import { useWalletClient } from 'wagmi'

import { WalletApprovalPendingMessage } from '~/components/Toast'
import { WaterfallFormTranche } from '~/components/split-editor/WaterfallSplitAddressEntry'
import { ADDRESS_ZERO } from '~/constants/addresses'
import { CHAIN_INFO } from '~/constants/chains'
import { DISTRIBUTOR_FEE_MAX_DECIMALS, ZERO } from '~/constants/splits'
import { useAppDispatch, useAppSelector } from '~/hooks/redux'
import { useEventHandlers } from '~/hooks/useEventHandler'
import { useNavigation } from '~/hooks/useNavigation'
import { useSetLabel } from '~/hooks/useRequests'
import { useTransactionError, useTransactionPending } from '~/hooks/utils'
import { selectWeb3Chain, splitsActions } from '~/store/splitsSlice'
import {
  IAddress,
  IPassThroughWallet,
  IRecipient,
  ISplit,
  ISwapper,
  ILabel,
} from '~/types'
import { getAddress, isEthOrWrappedEth } from '~/utils/addresses'
import { lowercaseFirstLetter } from '~/utils/display'
import { getBigNumberFromPercent } from '~/utils/numbers'
import { getReadPublicClient, getTransactionOverrides } from '~/utils/requests'
import { getUpdateSplitBytes } from '~/utils/splits'
import {
  getEditBeneficiaryBytes,
  getEditTokenToBeneficiaryBytes,
} from '~/utils/swapper'
import { getSwapRoutes } from '~/utils/swapper/swapRouter'
import {
  getTokenTransferApprovalBytes,
  getTokenTransferBytes,
  getWethDepositBytes,
  getWethWithdrawalBytes,
} from '~/utils/tokenTransfer'
import { getTokenData } from '~/utils/tokens'
import { sendTrackingData } from '~/utils/tracking'

export const useCreateRecoup = (): {
  createRecoup: (
    token: string,
    nonWaterfallRecipientAddress: string | undefined,
    nonWaterfallRecipientTrancheIndex: number | undefined,
    tranches: WaterfallFormTranche[],
    label: ILabel | undefined,
  ) => Promise<void>
  isProcessing: boolean
} => {
  const navigate = useNavigation()
  const appDispatch = useAppDispatch()
  const [isProcessing, setIsProcessing] = useState(false)
  const chain = useAppSelector(selectWeb3Chain)
  const { data: walletClient } = useWalletClient()

  const isCanceled = useRef<boolean>(false)
  useEffect(() => {
    return () => {
      isCanceled.current = true
    }
  }, [])

  const toastId = useRef<string | number>('')
  const toastMessage = 'Creating Waterfall'
  const { createRecoup: sdkCreateRecoup, error, txHash } = sdkCreateRecoupHook()
  useTransactionPending({
    txHash,
    toastId: toastId.current,
    toastMessage,
  })
  useTransactionError({
    error,
    toastMessage,
    toastId: toastId.current,
    isProcessing,
  })

  const { setLabel } = useSetLabel()

  const createRecoup = useCallback(
    async (
      token: string,
      nonWaterfallRecipientAddress: string | undefined,
      nonWaterfallRecipientTrancheIndex: number | undefined,
      tranches: WaterfallFormTranche[],
      label: ILabel | undefined,
    ) => {
      if (!walletClient) return

      if (tranches.length < 2)
        throw new Error('At least two recipients required')

      if (
        nonWaterfallRecipientAddress &&
        nonWaterfallRecipientTrancheIndex !== undefined
      )
        throw new Error('Only one value allowed for non waterfall recipient')
      if (
        !nonWaterfallRecipientAddress &&
        nonWaterfallRecipientTrancheIndex === undefined
      )
        throw new Error(
          'At least one value required for non waterfall recipient',
        )

      toastId.current = toast.loading(
        <WalletApprovalPendingMessage message={`${toastMessage}...`} />,
      )
      setIsProcessing(true)
      try {
        const formattedTranches = tranches.map((tranche, index) => {
          const trancheSize =
            !tranche.size || index === tranches.length - 1
              ? undefined
              : tranche.size

          if (tranche.recipients.length === 1) {
            return {
              recipient: tranche.recipients[0].address,
              size: trancheSize,
            }
          }

          return {
            recipient: {
              recipients: tranche.recipients.map((recipient) => {
                if (recipient.ownership === undefined)
                  throw new Error('Ownership required')
                return {
                  address: recipient.address,
                  percentAllocation: recipient.ownership,
                }
              }),
              controller: tranche.controller,
              distributorFeePercent: round(
                tranche.distributionFee,
                DISTRIBUTOR_FEE_MAX_DECIMALS,
              ),
            },
            size: trancheSize,
          }
        })
        const result = await sdkCreateRecoup({
          token,
          tranches: formattedTranches,
          nonWaterfallRecipientAddress,
          nonWaterfallRecipientTrancheIndex,
          transactionOverrides: getTransactionOverrides(),
        })
        const event = result?.[0]
        const decodedLog = event
          ? decodeEventLog({
              abi: recoupFactoryAbi,
              data: event.data,
              topics: event.topics,
            })
          : undefined
        const waterfallModuleId = decodedLog?.args?.waterfallModule

        if (event?.blockNumber && waterfallModuleId) {
          sendTrackingData('createdRecoup', {
            token,
            waterfallModuleId,
          })

          appDispatch(
            splitsActions.loadingAccount({
              address: waterfallModuleId,
              blockNumber: Number(event.blockNumber),
            }),
          )

          if (label && label.name.length > 0 && chain) {
            setLabel(
              { address: waterfallModuleId, chainId: chain.id },
              label.name,
              label.isGlobal,
            )
          }

          navigate(`/accounts/${waterfallModuleId}`)

          toast.success('Waterfall created!', {
            id: toastId.current,
          })
        } else {
          toast.error(`Error ${lowercaseFirstLetter(toastMessage)}`, {
            id: toastId.current,
          })
        }
      } finally {
        if (!isCanceled.current) setIsProcessing(false)
      }
    },
    [walletClient, sdkCreateRecoup, chain, appDispatch, navigate, setLabel],
  )

  return { createRecoup, isProcessing }
}

type CreateDiversifierConfig = {
  owner: string
  oracle: string
  defaultScaledOfferFactor: number
  pairOverrides: {
    base: string
    quote: string
    scaledOfferFactor: number
  }[]
  recipients: {
    address?: string
    swapperParams?: {
      beneficiary: string
      tokenToBeneficiary: string
    }
    ownership: number
  }[]
  label: ILabel | undefined
}

export const useCreateDiversifier = (): {
  createDiversifier: (inputs: CreateDiversifierConfig) => Promise<void>
  isProcessing: boolean
} => {
  const navigate = useNavigation()
  const appDispatch = useAppDispatch()
  const [isProcessing, setIsProcessing] = useState(false)
  const { data: walletClient } = useWalletClient()
  const chain = useAppSelector(selectWeb3Chain)

  const isCanceled = useRef<boolean>(false)
  useEffect(() => {
    return () => {
      isCanceled.current = true
    }
  }, [])

  const toastId = useRef<string | number>('')
  const toastMessage = 'Creating Diversifier'
  const {
    createDiversifier: sdkCreateDiversifier,
    error,
    txHash,
  } = sdkCreateDiversifierHook()
  useTransactionPending({
    txHash,
    toastId: toastId.current,
    toastMessage,
  })
  useTransactionError({
    error,
    toastMessage,
    toastId: toastId.current,
    isProcessing,
  })
  const { setLabel } = useSetLabel()

  const createDiversifier = useCallback(
    async (inputs: CreateDiversifierConfig) => {
      if (!walletClient) return

      const {
        owner,
        oracle,
        defaultScaledOfferFactor,
        pairOverrides,
        recipients,
        label,
      } = inputs

      if (recipients.length < 2)
        throw new Error('At least 2 recipients required')

      toastId.current = toast.loading(
        <WalletApprovalPendingMessage message={`${toastMessage}...`} />,
      )
      setIsProcessing(true)
      try {
        const result = await sdkCreateDiversifier({
          owner,
          oracleParams: {
            address: oracle,
          },
          recipients: recipients.map((recipient) => {
            if (recipient.address) {
              return {
                address: recipient.address,
                percentAllocation: recipient.ownership,
              }
            }
            if (!recipient.swapperParams)
              throw new Error('One of address or swapper params required')

            return {
              swapperParams: {
                ...recipient.swapperParams,
                defaultScaledOfferFactorPercent: defaultScaledOfferFactor,
                scaledOfferFactorOverrides: pairOverrides.map(
                  (overrideData) => {
                    return {
                      baseToken: overrideData.base,
                      quoteToken: overrideData.quote,
                      scaledOfferFactorPercent: overrideData.scaledOfferFactor,
                    }
                  },
                ),
              },
              percentAllocation: recipient.ownership,
            }
          }),
          transactionOverrides: getTransactionOverrides(),
        })
        const event = result?.[0]
        const decodedLog = event
          ? decodeEventLog({
              abi: diversifierFactoryAbi,
              data: event.data,
              topics: event.topics,
            })
          : undefined
        const passThroughWalletId = decodedLog?.args?.diversifier

        if (event?.blockNumber && passThroughWalletId) {
          sendTrackingData('createdDiversifier', {
            owner,
            numRecipients: recipients.length,
            passThroughWalletId,
          })

          appDispatch(
            splitsActions.loadingAccount({
              address: passThroughWalletId,
              blockNumber: Number(event.blockNumber),
            }),
          )

          if (label && label.name.length > 0 && chain) {
            setLabel(
              { address: passThroughWalletId, chainId: chain.id },
              label.name,
              label.isGlobal,
            )
          }

          navigate(`/accounts/${passThroughWalletId}`)

          toast.success('Diversifier created!', {
            id: toastId.current,
          })
        } else {
          toast.error(`Error ${lowercaseFirstLetter(toastMessage)}`, {
            id: toastId.current,
          })
        }
      } finally {
        if (!isCanceled.current) setIsProcessing(false)
      }
    },
    [
      walletClient,
      sdkCreateDiversifier,
      appDispatch,
      chain,
      navigate,
      setLabel,
    ],
  )

  return { createDiversifier, isProcessing }
}

type ExecCall = {
  to: string
  value: bigint
  data: string
}

export type EditDiversifierConfig = {
  swapperEdits?: {
    address: IAddress
    newBeneficiary?: IAddress
    newOutputToken?: IAddress
  }[]
  splitEdits?: {
    address: IAddress
    distributorFeePercent: number
    recipients: IRecipient[]
  }
}

export const useDiversifierEdit = (
  passThroughWalletAddress: string,
): {
  editDiversifier: (edits: EditDiversifierConfig) => Promise<void>
  isProcessing: boolean
} => {
  const [isProcessing, setIsProcessing] = useState(false)
  const chain = useAppSelector(selectWeb3Chain)
  const { handlePassThroughWalletExecCalls } = useEventHandlers()

  const isCanceled = useRef<boolean>(false)
  useEffect(() => {
    return () => {
      isCanceled.current = true
    }
  }, [])

  const toastId = useRef<string | number>('')
  const toastMessage = 'Updating Diversifier'
  const { execCalls: sdkExecCalls, error, txHash } = sdkExecCallsHook()
  useTransactionPending({
    txHash,
    toastId: toastId.current,
    toastMessage,
  })
  useTransactionError({
    error,
    toastMessage,
    toastId: toastId.current,
    isProcessing,
  })

  const editDiversifier = useCallback(
    async ({ swapperEdits, splitEdits }: EditDiversifierConfig) => {
      if (!chain) return

      toastId.current = toast.loading(
        <WalletApprovalPendingMessage message={`${toastMessage}...`} />,
      )
      setIsProcessing(true)
      try {
        const editSwapperBeneficiaryCalls = (swapperEdits ?? [])
          .filter((swapperEditData) => swapperEditData.newBeneficiary)
          .map((swapperEditData) => {
            if (!swapperEditData.newBeneficiary) throw new Error()
            return {
              to: swapperEditData.address,
              value: ZERO,
              data: getEditBeneficiaryBytes(swapperEditData.newBeneficiary),
            }
          })

        const editSwapperTokenToBeneficiaryCalls = (swapperEdits ?? [])
          .filter((swapperEditData) => swapperEditData.newOutputToken)
          .map((swapperEditData) => {
            if (!swapperEditData.newOutputToken) throw new Error()
            return {
              to: swapperEditData.address,
              value: ZERO,
              data: getEditTokenToBeneficiaryBytes(
                swapperEditData.newOutputToken,
              ),
            }
          })

        let editSplitCall = undefined
        if (splitEdits) {
          const totalOwnership = sumBy(splitEdits.recipients, 'ownership')

          const [recipientAddresses, recipientPercentAllocations] =
            splitEdits.recipients.reduce(
              (acc, recipient) => {
                acc[0].push(recipient.address)
                acc[1].push(
                  getBigNumberFromPercent(recipient.ownership, totalOwnership),
                )

                return acc
              },
              [[] as string[], [] as bigint[]],
            )

          editSplitCall = {
            to: getSplitMainAddress(chain.id),
            value: ZERO,
            data: getUpdateSplitBytes(
              chain.id,
              splitEdits.address,
              recipientAddresses.map((address) => getAddress(address)),
              recipientPercentAllocations,
              getBigNumberFromPercent(
                splitEdits.distributorFeePercent,
                totalOwnership,
              ),
            ),
          }
        }

        const calls = [
          ...editSwapperBeneficiaryCalls,
          ...editSwapperTokenToBeneficiaryCalls,
        ]
        if (editSplitCall)
          calls.push({
            ...editSplitCall,
            to: getAddress(editSplitCall.to),
          })

        const result = await sdkExecCalls({
          passThroughWalletAddress,
          calls,
          transactionOverrides: getTransactionOverrides(),
        })
        const event = result?.[0]

        if (event) {
          sendTrackingData('ranEditDiversifier', {
            passThroughWalletId: passThroughWalletAddress,
            editSwapper: !!swapperEdits,
            editSplit: !!splitEdits,
          })

          handlePassThroughWalletExecCalls(event)

          toast.success('Diversifier updated!', {
            id: toastId.current,
          })
        } else {
          toast.error(`Error ${lowercaseFirstLetter(toastMessage)}`, {
            id: toastId.current,
          })
        }
      } finally {
        if (!isCanceled.current) setIsProcessing(false)
      }
    },
    [
      chain,
      passThroughWalletAddress,
      handlePassThroughWalletExecCalls,
      sdkExecCalls,
    ],
  )

  return {
    editDiversifier,
    isProcessing,
  }
}

type TransferAsset = {
  token: IAddress
  recipient: IAddress
  amount: bigint
  outputToken: IAddress
}

export const useDiversifierOwnerTrade = (): {
  ownerTrade: (
    passThroughWallet: IPassThroughWallet,
    split: ISplit,
    swappers: ISwapper[],
    tokens: IAddress[],
    initialCalls?: ExecCall[],
    slippagePercentage?: number,
  ) => Promise<void>
  isProcessing: boolean
} => {
  const chain = useAppSelector(selectWeb3Chain)
  const [isProcessing, setIsProcessing] = useState(false)
  const { data: walletClient } = useWalletClient()
  const { handlePassThroughWalletExecCalls } = useEventHandlers()

  const isCanceled = useRef<boolean>(false)
  useEffect(() => {
    return () => {
      isCanceled.current = true
    }
  }, [])

  const toastId = useRef<string | number>('')
  const toastMessage = 'Swapping funds'
  const { execCalls: sdkExecCalls, error, txHash } = sdkExecCallsHook()
  useTransactionPending({
    txHash,
    toastId: toastId.current,
    toastMessage,
  })
  useTransactionError({
    error,
    toastMessage,
    toastId: toastId.current,
    isProcessing,
  })

  const ownerTrade = useCallback(
    async (
      passThroughWallet: IPassThroughWallet,
      split: ISplit,
      swappers: ISwapper[],
      tokens: IAddress[],
      initialCalls?: ExecCall[],
      slippagePercentage?: number,
    ) => {
      if (!chain) return
      if (!walletClient) {
        toast.error('Wallet not connected')
        return
      }

      const wrappedNativeTokenAddress =
        CHAIN_INFO[chain.id].wrappedNativeTokenAddress
      if (!wrappedNativeTokenAddress) throw new Error('Invalid chain')

      toastId.current = toast.loading(
        <WalletApprovalPendingMessage message={`${toastMessage}...`} />,
      )
      setIsProcessing(true)
      try {
        const readPublicClient = getReadPublicClient(chain.id)
        const swappersByAddress = keyBy(swappers, 'address')

        const [directTransferAssets, wrappedTokenAssets, swapAssets] =
          tokens.reduce(
            (acc, token) => {
              split.recipients.map((recipient) => {
                const amount =
                  passThroughWallet.balanceQuoteAmounts[token][
                    recipient.address
                  ].inputAmount
                const swapper = swappersByAddress[recipient.address]
                if (swapper) {
                  if (token === swapper.tokenToBeneficiary) {
                    acc[0].push({
                      token,
                      amount,
                      recipient: swapper.beneficiary,
                      outputToken: token,
                    })
                  } else if (
                    isEthOrWrappedEth(chain.id, token) &&
                    isEthOrWrappedEth(chain.id, swapper.tokenToBeneficiary)
                  ) {
                    acc[1].push({
                      token,
                      amount,
                      recipient: swapper.beneficiary,
                      outputToken: swapper.tokenToBeneficiary,
                    })
                  } else {
                    acc[2].push({
                      token,
                      amount,
                      recipient: swapper.beneficiary,
                      outputToken: swapper.tokenToBeneficiary,
                    })
                  }
                } else {
                  acc[0].push({
                    token,
                    amount,
                    recipient: recipient.address,
                    outputToken: token,
                  })
                }
              })

              return acc
            },
            [[], [], []] as [TransferAsset[], TransferAsset[], TransferAsset[]],
          )

        const wethDeposits = wrappedTokenAssets
          .filter(
            (assetData) => assetData.outputToken === wrappedNativeTokenAddress,
          )
          .map((assetData) => {
            return {
              amount: assetData.amount,
              bytes: getWethDepositBytes(),
            }
          })
        const wethWithdrawals = wrappedTokenAssets
          // Need to reverse this to help the subgraph process these events more easily.
          .reverse()
          .filter((assetData) => assetData.outputToken === ADDRESS_ZERO)
          .map((assetData) => {
            return {
              amount: ZERO,
              bytes: getWethWithdrawalBytes(assetData.amount),
            }
          })
        const directTransfers = [
          ...directTransferAssets,
          ...wrappedTokenAssets,
        ].map((assetData) => {
          return {
            amount: assetData.amount,
            recipient: assetData.recipient,
            token: assetData.outputToken,
            bytes: getTokenTransferBytes(assetData.recipient, assetData.amount),
          }
        })

        const tokenDataList = await Promise.all(
          swapAssets.map(async (assetData) => {
            if (!assetData.outputToken)
              throw new Error('output token required for swap')

            const [tokenData, outputTokenData] = await Promise.all([
              getTokenData(chain.id, assetData.token, readPublicClient),
              getTokenData(chain.id, assetData.outputToken, readPublicClient),
            ])

            return {
              address: assetData.token,
              amount: assetData.amount,
              recipient: assetData.recipient,
              outputToken: {
                address: assetData.outputToken,
                ...outputTokenData,
              },
              ...tokenData,
            }
          }),
        )

        const trades = await Promise.all(
          tokenDataList.map(async (tokenData) => {
            const tradeRoute = await getSwapRoutes({
              chainId: chain.id,
              receiver: tokenData.recipient,
              outputToken: {
                address: tokenData.outputToken.address,
                decimals: tokenData.outputToken.decimals,
              },
              inputTokens: [
                {
                  address: tokenData.address,
                  amount: tokenData.amount,
                  decimals: tokenData.decimals,
                },
              ],
              slippagePercentage,
            })
            if (!tradeRoute) throw new Error()

            return tradeRoute[0]
          }),
        )

        // Need to combine approvals for the same token into a single approval call
        const tokensForTransferApproval = tokenDataList.reduce(
          (acc, tokenData, index) => {
            if (tokenData.address === ADDRESS_ZERO) return acc

            const trade = trades[index]

            acc[tokenData.address] = acc[tokenData.address] ?? {
              decimals: tokenData.decimals,
              amount: ZERO,
              approveAddress: trade.routerAddress,
            }
            acc[tokenData.address].amount =
              acc[tokenData.address].amount + tokenData.amount

            return acc
          },
          {} as {
            [token: string]: {
              approveAddress: string
              decimals: number
              amount: bigint
            }
          },
        )
        const transferApprovals = Object.keys(tokensForTransferApproval).map(
          (token) => {
            return {
              token,
              transferApprovalBytes: getTokenTransferApprovalBytes(
                tokensForTransferApproval[token].approveAddress,
                tokensForTransferApproval[token],
              ),
            }
          },
        )

        let calls = initialCalls ?? []
        calls = calls.concat(
          wethDeposits.map((wethDepositData) => {
            return {
              to: wrappedNativeTokenAddress,
              value: wethDepositData.amount,
              data: wethDepositData.bytes,
            }
          }),
        )
        calls = calls.concat(
          wethWithdrawals.map((wethWithdrawalData) => {
            return {
              to: wrappedNativeTokenAddress,
              value: wethWithdrawalData.amount,
              data: wethWithdrawalData.bytes,
            }
          }),
        )
        calls = calls.concat(
          directTransfers.map((directTransferData) => {
            return {
              to:
                directTransferData.token === ADDRESS_ZERO
                  ? directTransferData.recipient
                  : directTransferData.token,
              value:
                directTransferData.token === ADDRESS_ZERO
                  ? directTransferData.amount
                  : ZERO,
              data:
                directTransferData.token === ADDRESS_ZERO
                  ? '0x'
                  : directTransferData.bytes,
            }
          }),
        )
        calls = calls.concat(
          transferApprovals.map((transferApprovalData) => {
            return {
              to: transferApprovalData.token,
              value: ZERO,
              data: transferApprovalData.transferApprovalBytes,
            }
          }),
        )
        calls = calls.concat(
          trades.map((tradeData) => {
            return {
              to: tradeData.routerAddress,
              value:
                tradeData.tokenIn === ADDRESS_ZERO
                  ? BigInt(tradeData.amountIn)
                  : BigInt(0),
              data: tradeData.data,
            }
          }),
        )

        const result = await sdkExecCalls({
          passThroughWalletAddress: passThroughWallet.address,
          calls,
          transactionOverrides: getTransactionOverrides(),
        })
        const event = result?.[0]

        if (event) {
          sendTrackingData('startedDiversifierOwnerTrade', {
            passThroughWalletId: passThroughWallet.address,
            inputTokens: tokens,
          })

          handlePassThroughWalletExecCalls(event)

          toast.success('Funds swapped!', {
            id: toastId.current,
          })
        } else {
          toast.error(`Error ${lowercaseFirstLetter(toastMessage)}`, {
            id: toastId.current,
          })
        }
      } finally {
        if (!isCanceled.current) setIsProcessing(false)
      }
    },
    [chain, walletClient, sdkExecCalls, handlePassThroughWalletExecCalls],
  )

  useEffect(() => {
    if (error) {
      if (
        (error.shortMessage as string).includes('Return amount is not enough')
      ) {
        toast.error(
          `Trade price impact is too high, please adjust slippage or try again later`,
          {
            id: toastId.current,
          },
        )
      }
    }
  }, [error])

  return {
    ownerTrade,
    isProcessing,
  }
}
