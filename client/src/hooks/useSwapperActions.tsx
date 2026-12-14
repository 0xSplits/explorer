import React, { useCallback, useEffect, useRef, useState } from 'react'

import { CallData } from '@0xsplits/splits-sdk'
import { UNIVERSAL_SWAP_ADDRESS } from '@0xsplits/splits-sdk/constants'
import { swapperFactoryAbi } from '@0xsplits/splits-sdk/constants/abi'
import {
  useCreateSwapper as sdkCreateSwapperHook,
  useUniversalSwap as sdkUniversalFlashHook,
  useSwapperExecCalls as sdkExecCallsHook,
  useSwapperPause as sdkSwapperPauseHook,
  useSwapperSetBeneficiary as sdkSetBeneficiaryHook,
  useSwapperSetTokenToBeneficiary as sdkSetTokenHook,
  useSwapperSetOracle as sdkSetOracleHook,
  useSwapperSetDefaultScaledOfferFactor as sdkSetDefaultScaledOfferFactorHook,
  useSwapperSetScaledOfferFactorOverrides as sdkSetScaledOfferFactorOverridesHook,
} from '@0xsplits/splits-sdk-react'
import { Dictionary } from 'lodash'
import { toast } from 'sonner'
import { Call, decodeEventLog, getAddress, isAddress } from 'viem'
import { useWalletClient } from 'wagmi'

import { WalletApprovalPendingMessage } from '~/components/Toast'
import { ADDRESS_ZERO } from '~/constants/addresses'
import { CHAIN_INFO, SupportedChainId } from '~/constants/chains'
import { ZERO } from '~/constants/splits'
import { useAppDispatch, useAppSelector } from '~/hooks/redux'
import { useEventHandlers } from '~/hooks/useEventHandler'
import { useNavigation } from '~/hooks/useNavigation'
import { useSetLabel } from '~/hooks/useRequests'
import { useTransactionError, useTransactionPending } from '~/hooks/utils'
import {
  selectWeb3Chain,
  selectWeb3SplitsClient,
  splitsActions,
} from '~/store/splitsSlice'
import { loadOracle } from '~/subgraph'
import { IAddress, IOracle, ISwapper, ILabel } from '~/types'
import { isEthOrWrappedEth } from '~/utils/addresses'
import { lowercaseFirstLetter } from '~/utils/display'
import { getReadPublicClient, getTransactionOverrides } from '~/utils/requests'
import { getInputAssets } from '~/utils/swapper'
import { SWAP_SLIPPAGE_TOLERANCE_PERCENT } from '~/utils/swapper/constants'
import { RouterType, getSwapRoutes } from '~/utils/swapper/swapRouter'
import {
  getTokenTransferApprovalBytes,
  getTokenTransferBytes,
  getWethDepositBytes,
  getWethWithdrawalBytes,
} from '~/utils/tokenTransfer'
import { getTokenData } from '~/utils/tokens'
import { sendTrackingData } from '~/utils/tracking'

type FlashInputAsset = {
  token: IAddress
  amountIn: bigint
  poolFee: number
  amountOutMin: bigint
}

export const useCreateSwapper = (): {
  createSwapper: (
    tokenToBeneficiary: string,
    beneficiary: string,
    owner: string,
    oracle: string,
    defaultScaledOfferFactor: number,
    pairOverrides: {
      base: string
      quote: string
      scaledOfferFactor: number
    }[],
    label: ILabel | undefined,
  ) => Promise<void>
  isProcessing: boolean
} => {
  const appDispatch = useAppDispatch()
  const navigate = useNavigation()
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
  const toastMessage = 'Creating Swapper'
  const {
    createSwapper: sdkCreateSwapper,
    error,
    txHash,
  } = sdkCreateSwapperHook()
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

  const createSwapper = useCallback(
    async (
      tokenToBeneficiary: string,
      beneficiary: string,
      owner: string,
      oracle: string,
      defaultScaledOfferFactor: number,
      pairOverrides: {
        base: string
        quote: string
        scaledOfferFactor: number
      }[],
      label: ILabel | undefined,
    ) => {
      if (!walletClient) return

      toastId.current = toast.loading(
        <WalletApprovalPendingMessage message={`${toastMessage}...`} />,
      )
      setIsProcessing(true)
      try {
        const result = await sdkCreateSwapper({
          owner,
          beneficiary,
          tokenToBeneficiary,
          oracleParams: {
            address: oracle,
          },
          defaultScaledOfferFactorPercent: defaultScaledOfferFactor,
          scaledOfferFactorOverrides: pairOverrides.map((overrideData) => {
            return {
              baseToken: overrideData.base,
              quoteToken: overrideData.quote,
              scaledOfferFactorPercent: overrideData.scaledOfferFactor,
            }
          }),
          transactionOverrides: getTransactionOverrides(),
        })

        const event = result?.[0]
        const decodedLog = event
          ? decodeEventLog({
              abi: swapperFactoryAbi,
              data: event.data,
              topics: event.topics,
            })
          : undefined
        const swapperId = decodedLog?.args.swapper

        if (event?.blockNumber && swapperId) {
          sendTrackingData('createdSwapper', {
            tokenToBeneficiary,
            beneficiary,
            owner,
            numPairOverrides: pairOverrides.length,
          })

          appDispatch(
            splitsActions.loadingAccount({
              address: swapperId,
              blockNumber: Number(event.blockNumber),
            }),
          )

          if (label && label.name.length > 0 && chain) {
            setLabel(
              { address: swapperId, chainId: chain.id },
              label.name,
              label.isGlobal,
            )
          }

          navigate(`/accounts/${swapperId}`)

          toast.success('Swapper created!', {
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
    [walletClient, sdkCreateSwapper, appDispatch, chain, navigate, setLabel],
  )

  return { createSwapper, isProcessing }
}

export const useUniversalFlashFunds = (): {
  universalFlashFunds: ({
    swapperId,
    inputAssets,
    calls,
    outputToken,
  }: {
    swapperId: string
    inputAssets: FlashInputAsset[]
    calls: Call[]
    outputToken: string
  }) => Promise<void>
  universalFlashFundsCallData: ({
    swapperId,
    inputAssets,
    calls,
  }: {
    swapperId: string
    inputAssets: FlashInputAsset[]
    calls: Call[]
  }) => Promise<CallData>
  universalFlashFundsGasEstimate: ({
    swapperId,
    inputAssets,
    calls,
  }: {
    swapperId: string
    inputAssets: FlashInputAsset[]
    calls: Call[]
  }) => Promise<bigint | undefined>
  isProcessing: boolean
} => {
  const chain = useAppSelector(selectWeb3Chain)
  const [isProcessing, setIsProcessing] = useState(false)
  const { data: walletClient } = useWalletClient()
  const { handleFlashFunds } = useEventHandlers()

  const splitsClient = useAppSelector(selectWeb3SplitsClient)

  const isCanceled = useRef<boolean>(false)
  useEffect(() => {
    return () => {
      isCanceled.current = true
    }
  }, [])

  const toastId = useRef<string | number>('')
  const toastMessage = 'Swapping funds'
  const { universalSwap: sdkFlash, error, txHash } = sdkUniversalFlashHook()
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

  const universalFlashFunds = useCallback(
    async ({
      swapperId,
      inputAssets,
      calls,
      outputToken,
    }: {
      swapperId: string
      inputAssets: FlashInputAsset[]
      calls: Call[]
      outputToken: string
    }) => {
      if (!chain) return
      if (!walletClient) {
        toast.error('Wallet not connected')
        return
      }

      toastId.current = toast.loading(
        <WalletApprovalPendingMessage message={`${toastMessage}...`} />,
      )
      setIsProcessing(true)
      try {
        const result = await sdkFlash({
          swapperAddress: swapperId,
          inputAssets: getInputAssets(inputAssets),
          calls,
          transactionOverrides: getTransactionOverrides(),
        })
        const event = result?.[0]

        if (event) {
          sendTrackingData('ranFlashFunds', {
            swapperId,
            outputToken,
            inputTokens: inputAssets.map((inputAsset) => inputAsset.token),
          })

          handleFlashFunds(event)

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
    [chain, walletClient, handleFlashFunds, sdkFlash],
  )

  const universalFlashFundsCallData = useCallback(
    async ({
      swapperId,
      inputAssets,
      calls,
    }: {
      swapperId: string
      inputAssets: FlashInputAsset[]
      calls: Call[]
    }) => {
      let result
      if (splitsClient && chain)
        if (walletClient) {
          result = await splitsClient.swapper?.callData.universalSwap({
            swapperAddress: swapperId,
            inputAssets: getInputAssets(inputAssets),
            calls,
          })
        } else {
          toast.error('Wallet not connected')
        }

      return result as unknown as Promise<CallData>
    },
    [chain, walletClient, splitsClient],
  )

  const universalFlashFundsGasEstimate = useCallback(
    async ({
      swapperId,
      inputAssets,
      calls,
    }: {
      swapperId: string
      inputAssets: FlashInputAsset[]
      calls: Call[]
    }) => {
      if (splitsClient?.swapper && chain) {
        const gasEstimate =
          await splitsClient.swapper.estimateGas.universalSwap({
            swapperAddress: swapperId,
            inputAssets: getInputAssets(inputAssets),
            calls,
            transactionOverrides: getTransactionOverrides(),
          })
        return gasEstimate
      }
    },
    [chain, splitsClient],
  )

  return {
    universalFlashFunds,
    universalFlashFundsCallData,
    universalFlashFundsGasEstimate,
    isProcessing,
  }
}

type ExecCall = {
  to: string
  value: bigint
  data: string
}

export const useOwnerTrade = (): {
  ownerTrade: (
    swapper: ISwapper,
    inputAssets: FlashInputAsset[],
    initialCalls?: ExecCall[],
    slippagePercentage?: number,
  ) => Promise<void>
  isProcessing: boolean
} => {
  const chain = useAppSelector(selectWeb3Chain)
  const [isProcessing, setIsProcessing] = useState(false)
  const { data: walletClient } = useWalletClient()
  const { handleSwapperExecCalls } = useEventHandlers()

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
      swapper: ISwapper,
      inputAssets: FlashInputAsset[],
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

        const [sameTokenAssets, wrappedTokenAssets, otherTokenAssets] =
          inputAssets.reduce(
            (acc, inputAsset) => {
              if (inputAsset.token === swapper.tokenToBeneficiary)
                acc[0].push(inputAsset)
              else if (
                isEthOrWrappedEth(chain.id, inputAsset.token) &&
                isEthOrWrappedEth(chain.id, swapper.tokenToBeneficiary)
              ) {
                acc[1].push(inputAsset)
              } else {
                acc[2].push(inputAsset)
              }

              return acc
            },
            [[], [], []] as [
              FlashInputAsset[],
              FlashInputAsset[],
              FlashInputAsset[],
            ],
          )

        const wethDeposits =
          swapper.tokenToBeneficiary === wrappedNativeTokenAddress
            ? wrappedTokenAssets.map((inputAsset) => {
                return {
                  amount: inputAsset.amountIn,
                  bytes: getWethDepositBytes(),
                }
              })
            : []
        const wethWithdrawals =
          swapper.tokenToBeneficiary === ADDRESS_ZERO
            ? wrappedTokenAssets.map((inputAsset) => {
                return {
                  amount: ZERO,
                  bytes: getWethWithdrawalBytes(inputAsset.amountIn),
                }
              })
            : []
        const directTransfers = [...sameTokenAssets, ...wrappedTokenAssets].map(
          (inputAsset) => {
            return {
              amount: inputAsset.amountIn,
              bytes: getTokenTransferBytes(
                swapper.beneficiary,
                inputAsset.amountIn,
              ),
            }
          },
        )

        const tokenDataList = await Promise.all(
          otherTokenAssets.map(async (inputAsset) => {
            const tokenData = await getTokenData(
              chain.id,
              inputAsset.token,
              readPublicClient,
            )
            return {
              address: inputAsset.token,
              amount: inputAsset.amountIn,
              ...tokenData,
            }
          }),
        )
        const outputTokenData = await getTokenData(
          chain.id,
          swapper.tokenToBeneficiary,
          readPublicClient,
        )

        const tokenDataMap = tokenDataList.reduce(
          (acc, token) => {
            acc[token.address] = {
              amount: token.amount,
              decimals: token.decimals,
            }
            return acc
          },
          {} as Dictionary<{ amount: bigint; decimals: number }>,
        )

        const tokenTrades = await getSwapRoutes({
          chainId: swapper.chainId,
          sender: swapper.address,
          receiver: swapper.beneficiary,
          outputToken: {
            address: swapper.tokenToBeneficiary,
            decimals: outputTokenData.decimals,
          },
          inputTokens: tokenDataList,
          slippagePercentage,
        })

        if (!tokenTrades) throw new Error()

        // A route that fell back to a thin pool quotes far below what the
        // owner saw. Reject it instead of signing the swap.
        const slippageFactor = BigInt(
          Math.round(
            (100 - (slippagePercentage ?? SWAP_SLIPPAGE_TOLERANCE_PERCENT)) *
              100,
          ),
        )
        const amountOutMinByToken = Object.fromEntries(
          inputAssets.map((inputAsset) => [
            inputAsset.token,
            (inputAsset.amountOutMin * slippageFactor) / 10000n,
          ]),
        )
        const isUnderQuoted = tokenTrades.some(
          (trade) =>
            BigInt(trade.amountOut) <
            (amountOutMinByToken[trade.tokenIn] ?? 0n),
        )
        if (isUnderQuoted) {
          toast.error(
            'Swap quote dropped below the displayed amount, please reload and try again',
            { id: toastId.current },
          )
          return
        }

        const tokenCalls = tokenTrades
          .map((trade) => {
            if (trade.tokenIn === ADDRESS_ZERO) return ''
            const tokenData = tokenDataMap[trade.tokenIn]
            if (trade.routerType === RouterType.UniswapUniversal) {
              return getTokenTransferBytes(
                trade.routerAddress,
                tokenData.amount,
              )
            } else {
              return getTokenTransferApprovalBytes(trade.routerAddress, {
                decimals: tokenData.decimals,
                amount: tokenData.amount,
              })
            }
          })
          .filter((transferData) => transferData !== '')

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
                swapper.tokenToBeneficiary === ADDRESS_ZERO
                  ? swapper.beneficiary
                  : swapper.tokenToBeneficiary,
              value:
                swapper.tokenToBeneficiary === ADDRESS_ZERO
                  ? directTransferData.amount
                  : ZERO,
              data:
                swapper.tokenToBeneficiary === ADDRESS_ZERO
                  ? '0x'
                  : directTransferData.bytes,
            }
          }),
        )
        calls = calls.concat(
          tokenCalls.map((tokenCall, index) => {
            const tokenAddress = tokenDataList[index].address
            return {
              to: tokenAddress,
              value: ZERO,
              data: tokenCall,
            }
          }),
        )
        calls = calls.concat(
          tokenTrades.map((tradeData) => {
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
          swapperAddress: swapper.address,
          calls,
          transactionOverrides: getTransactionOverrides(),
        })

        const event = result?.[0]

        if (event) {
          sendTrackingData('ranOwnerTrade', {
            swapperId: swapper.address,
            outputToken: swapper.tokenToBeneficiary,
            inputTokens: inputAssets.map((inputAsset) => inputAsset.token),
          })

          handleSwapperExecCalls(event)

          toast.success('Funds swapped!', {
            id: toastId.current,
          })
        }
      } finally {
        if (!isCanceled.current) setIsProcessing(false)
      }
    },
    [chain, walletClient, handleSwapperExecCalls, sdkExecCalls],
  )

  return {
    ownerTrade,
    isProcessing,
  }
}

export const useSetPaused = (
  swapperId: string,
): {
  setPaused: (newPauseState: boolean) => Promise<void>
  isProcessing: boolean
} => {
  const chain = useAppSelector(selectWeb3Chain)
  const [isProcessing, setIsProcessing] = useState(false)
  const { data: walletClient } = useWalletClient()
  const { handleSwapperPause } = useEventHandlers()

  const isCanceled = useRef<boolean>(false)
  useEffect(() => {
    return () => {
      isCanceled.current = true
    }
  }, [])

  const toastId = useRef<string | number>('')
  const toastMessage = 'Updating pause'
  const { setPaused: sdkSetPaused, error, txHash } = sdkSwapperPauseHook()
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

  const setPaused = useCallback(
    async (paused: boolean) => {
      if (!chain) return
      if (!walletClient) {
        toast.error('Wallet not connected')
        return
      }

      toastId.current = toast.loading(
        <WalletApprovalPendingMessage message={`${toastMessage}...`} />,
      )
      setIsProcessing(true)
      try {
        const result = await sdkSetPaused({
          swapperAddress: swapperId,
          paused,
          transactionOverrides: getTransactionOverrides(),
        })
        const event = result?.[0]

        if (event) {
          sendTrackingData('pausedSwapper', {
            swapperId,
            paused,
          })

          handleSwapperPause(event)

          toast.success(paused ? 'Swapper paused!' : 'Swapper unpaused!', {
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
    [chain, walletClient, handleSwapperPause, swapperId, sdkSetPaused],
  )

  return {
    setPaused,
    isProcessing,
  }
}

export const useUpdateSwapper = (
  swapperId: string,
): {
  updateSwapperToken: (token: string) => Promise<void>
  updateSwapperBeneficiary: (beneficiary: string) => Promise<void>
  updateSwapperOracle: (oracle: string) => Promise<void>
  updateSwapperDefaultScaledOfferFactor: (
    defaultScaledOfferFactor: number,
  ) => Promise<void>
  updateSwapperPairOverrides: (
    pairOverrides: {
      base: string
      quote: string
      scaledOfferFactor: number
    }[],
  ) => Promise<void>
  isUpdatingToken: boolean
  isUpdatingBeneficiary: boolean
  isUpdatingOracle: boolean
  isUpdatingDefaultScaledOfferFactor: boolean
  isUpdatingPairOverrides: boolean
} => {
  const { data: walletClient } = useWalletClient()
  const [isUpdatingToken, setIsUpdatingToken] = useState(false)
  const [isUpdatingBeneficiary, setIsUpdatingBeneficiary] = useState(false)
  const [isUpdatingOracle, setIsUpdatingOracle] = useState(false)
  const [
    isUpdatingDefaultScaledOfferFactor,
    setIsUpdatingDefaultScaledOfferFactor,
  ] = useState(false)
  const [isUpdatingPairOverrides, setIsUpdatingPairOverrides] = useState(false)
  const {
    handleUpdateSwapperToken,
    handleUpdateSwapperBeneficiary,
    handleUpdateSwapperOracle,
    handleUpdateSwapperDefaultScaledOfferFactor,
    handleUpdateSwapperPairOverrides,
  } = useEventHandlers()

  const isCanceled = useRef<boolean>(false)
  useEffect(() => {
    return () => {
      isCanceled.current = true
    }
  }, [])

  const ustToastId = useRef<string | number>('')
  const ustToastMessage = 'Updating token'
  const {
    setTokenToBeneficiary: sdkUpdateToken,
    error: ustError,
    txHash: ustTxHash,
  } = sdkSetTokenHook()
  useTransactionPending({
    txHash: ustTxHash,
    toastId: ustToastId.current,
    toastMessage: ustToastMessage,
  })
  useTransactionError({
    error: ustError,
    toastMessage: ustToastMessage,
    toastId: ustToastId.current,
    isProcessing: isUpdatingToken,
  })

  const updateSwapperToken = useCallback(
    async (token: string) => {
      if (!walletClient) {
        toast.error('Wallet not connected')
        return
      }

      ustToastId.current = toast.loading(
        <WalletApprovalPendingMessage message={`${ustToastMessage}...`} />,
      )
      setIsUpdatingToken(true)
      try {
        const result = await sdkUpdateToken({
          swapperAddress: swapperId,
          tokenToBeneficiary: token,
          transactionOverrides: getTransactionOverrides(),
        })
        const event = result?.[0]
        if (event) {
          handleUpdateSwapperToken(event)

          toast.success('Token updated!', {
            id: ustToastId.current,
          })
        } else {
          toast.error(`Error ${lowercaseFirstLetter(ustToastMessage)}`, {
            id: ustToastId.current,
          })
        }
      } finally {
        if (!isCanceled.current) setIsUpdatingToken(false)
      }
    },
    [walletClient, handleUpdateSwapperToken, swapperId, sdkUpdateToken],
  )

  const usbToastId = useRef<string | number>('')
  const usbToastMessage = 'Updating beneficiary'
  const {
    setBeneficiary: sdkUpdateBeneficiary,
    error: usbError,
    txHash: usbTxHash,
  } = sdkSetBeneficiaryHook()
  useTransactionPending({
    txHash: usbTxHash,
    toastId: usbToastId.current,
    toastMessage: usbToastMessage,
  })
  useTransactionError({
    error: usbError,
    toastMessage: usbToastMessage,
    toastId: usbToastId.current,
    isProcessing: isUpdatingBeneficiary,
  })

  const updateSwapperBeneficiary = useCallback(
    async (beneficiary: string) => {
      if (!walletClient) {
        toast.error('Wallet not connected')
        return
      }

      usbToastId.current = toast.loading(
        <WalletApprovalPendingMessage message={`${usbToastMessage}...`} />,
      )
      setIsUpdatingBeneficiary(true)
      try {
        const result = await sdkUpdateBeneficiary({
          swapperAddress: swapperId,
          beneficiary,
          transactionOverrides: getTransactionOverrides(),
        })
        const event = result?.[0]
        if (event) {
          handleUpdateSwapperBeneficiary(event)

          toast.success('Beneficiary updated!', {
            id: usbToastId.current,
          })
        } else {
          toast.error(`Error ${lowercaseFirstLetter(usbToastMessage)}`, {
            id: usbToastId.current,
          })
        }
      } finally {
        if (!isCanceled.current) setIsUpdatingBeneficiary(false)
      }
    },
    [
      walletClient,
      handleUpdateSwapperBeneficiary,
      swapperId,
      sdkUpdateBeneficiary,
    ],
  )

  const usoToastId = useRef<string | number>('')
  const usoToastMessage = 'Updating oracle'
  const {
    setOracle: sdkUpdateOracle,
    error: usoError,
    txHash: usoTxHash,
  } = sdkSetOracleHook()
  useTransactionPending({
    txHash: usoTxHash,
    toastId: usoToastId.current,
    toastMessage: usoToastMessage,
  })
  useTransactionError({
    error: usoError,
    toastMessage: usoToastMessage,
    toastId: usoToastId.current,
    isProcessing: isUpdatingOracle,
  })

  const updateSwapperOracle = useCallback(
    async (oracle: string) => {
      if (!walletClient) {
        toast.error('Wallet not connected')
        return
      }

      usoToastId.current = toast.loading(
        <WalletApprovalPendingMessage message={`${usoToastMessage}...`} />,
      )
      setIsUpdatingOracle(true)
      try {
        const result = await sdkUpdateOracle({
          swapperAddress: swapperId,
          oracle,
          transactionOverrides: getTransactionOverrides(),
        })
        const event = result?.[0]
        if (event) {
          handleUpdateSwapperOracle(event)

          toast.success('Oracle updated!', {
            id: usoToastId.current,
          })
        } else {
          toast.error(`Error ${lowercaseFirstLetter(usoToastMessage)}`, {
            id: usoToastId.current,
          })
        }
      } finally {
        if (!isCanceled.current) setIsUpdatingOracle(false)
      }
    },
    [walletClient, handleUpdateSwapperOracle, swapperId, sdkUpdateOracle],
  )

  const usdsofToastId = useRef<string | number>('')
  const usdsofToastMessage = 'Updating discount incentive'
  const {
    setDefaultScaledOfferFactor: sdkUpdateDefaultScaledOfferFactor,
    error: usdsofError,
    txHash: usdsofTxHash,
  } = sdkSetDefaultScaledOfferFactorHook()
  useTransactionPending({
    txHash: usdsofTxHash,
    toastId: usdsofToastId.current,
    toastMessage: usdsofToastMessage,
  })
  useTransactionError({
    error: usdsofError,
    toastMessage: usdsofToastMessage,
    toastId: usdsofToastId.current,
    isProcessing: isUpdatingDefaultScaledOfferFactor,
  })

  const updateSwapperDefaultScaledOfferFactor = useCallback(
    async (defaultScaledOfferFactor: number) => {
      if (!walletClient) {
        toast.error('Wallet not connected')
        return
      }

      usdsofToastId.current = toast.loading(
        <WalletApprovalPendingMessage message={`${usdsofToastMessage}...`} />,
      )
      setIsUpdatingDefaultScaledOfferFactor(true)
      try {
        const result = await sdkUpdateDefaultScaledOfferFactor({
          swapperAddress: swapperId,
          defaultScaledOfferFactorPercent: defaultScaledOfferFactor,
          transactionOverrides: getTransactionOverrides(),
        })
        const event = result?.[0]
        if (event) {
          handleUpdateSwapperDefaultScaledOfferFactor(event)

          toast.success('Discount incentive updated!', {
            id: usdsofToastId.current,
          })
        } else {
          toast.error(`Error ${lowercaseFirstLetter(usdsofToastMessage)}`, {
            id: usdsofToastId.current,
          })
        }
      } finally {
        if (!isCanceled.current) setIsUpdatingDefaultScaledOfferFactor(false)
      }
    },
    [
      walletClient,
      handleUpdateSwapperDefaultScaledOfferFactor,
      swapperId,
      sdkUpdateDefaultScaledOfferFactor,
    ],
  )

  const uspoToastId = useRef<string | number>('')
  const uspoToastMessage = 'Updating pair overrides'
  const {
    setScaledOfferFactorOverrides: sdkUpdatePairOverrides,
    error: uspoError,
    txHash: uspoTxHash,
  } = sdkSetScaledOfferFactorOverridesHook()
  useTransactionPending({
    txHash: uspoTxHash,
    toastId: uspoToastId.current,
    toastMessage: uspoToastMessage,
  })
  useTransactionError({
    error: uspoError,
    toastMessage: uspoToastMessage,
    toastId: uspoToastId.current,
    isProcessing: isUpdatingPairOverrides,
  })

  const updateSwapperPairOverrides = useCallback(
    async (
      pairOverrides: {
        base: string
        quote: string
        scaledOfferFactor: number
      }[],
    ) => {
      if (!walletClient) {
        toast.error('Wallet not connected')
        return
      }

      uspoToastId.current = toast.loading(
        <WalletApprovalPendingMessage message={`${uspoToastMessage}...`} />,
      )
      setIsUpdatingPairOverrides(true)
      try {
        const result = await sdkUpdatePairOverrides({
          swapperAddress: swapperId,
          scaledOfferFactorOverrides: pairOverrides.map((overrideData) => {
            return {
              baseToken: overrideData.base,
              quoteToken: overrideData.quote,
              scaledOfferFactorPercent: overrideData.scaledOfferFactor,
            }
          }),
          transactionOverrides: getTransactionOverrides(),
        })
        const event = result?.[0]
        if (event) {
          handleUpdateSwapperPairOverrides(event)

          toast.success('Pair overrides updated!', {
            id: uspoToastId.current,
          })
        } else {
          toast.error(`Error ${lowercaseFirstLetter(uspoToastMessage)}`, {
            id: uspoToastId.current,
          })
        }
      } finally {
        if (!isCanceled.current) setIsUpdatingPairOverrides(false)
      }
    },
    [
      walletClient,
      handleUpdateSwapperPairOverrides,
      swapperId,
      sdkUpdatePairOverrides,
    ],
  )

  return {
    updateSwapperToken,
    updateSwapperBeneficiary,
    updateSwapperOracle,
    updateSwapperDefaultScaledOfferFactor,
    updateSwapperPairOverrides,
    isUpdatingToken,
    isUpdatingBeneficiary,
    isUpdatingOracle,
    isUpdatingDefaultScaledOfferFactor,
    isUpdatingPairOverrides,
  }
}

export const useLookupOracle = (
  address: string,
  chainId?: SupportedChainId,
): {
  isLoading: boolean
  oracle: IOracle | undefined
} => {
  const [isLoading, setIsLoading] = useState(false)
  const [oracle, setOracle] = useState<IOracle | undefined>()

  useEffect(() => {
    let isCanceled = false

    const fetchOracle = async () => {
      if (!chainId) return
      try {
        setIsLoading(true)
        setOracle(undefined)

        const loadedOracle = await loadOracle(address, chainId)
        if (isCanceled) return
        setOracle(loadedOracle)
      } finally {
        // eslint-disable-next-line no-unsafe-finally
        if (isCanceled) return
        setIsLoading(false)
      }
    }

    if (isAddress(address)) fetchOracle()

    return () => {
      isCanceled = true
    }
  }, [address, chainId])

  return {
    isLoading,
    oracle,
  }
}

export const getCallsForUniversalSwap = async (
  swapper: ISwapper,
  inputAssets: FlashInputAsset[],
): Promise<Call[]> => {
  const chainId = swapper.chainId

  const wrappedNativeTokenAddress =
    CHAIN_INFO[chainId].wrappedNativeTokenAddress
  if (!wrappedNativeTokenAddress) throw new Error('Invalid chain')

  const readPublicClient = getReadPublicClient(chainId)

  const [wrappedTokenAssets, otherTokenAssets] = inputAssets.reduce(
    (acc, inputAsset) => {
      if (
        isEthOrWrappedEth(chainId, inputAsset.token) &&
        isEthOrWrappedEth(chainId, swapper.tokenToBeneficiary) &&
        getAddress(inputAsset.token) !== getAddress(swapper.tokenToBeneficiary)
      ) {
        acc[0].push(inputAsset)
      } else if (
        getAddress(inputAsset.token) !== getAddress(swapper.tokenToBeneficiary)
      ) {
        acc[1].push(inputAsset)
      }

      return acc
    },
    [[], []] as [FlashInputAsset[], FlashInputAsset[]],
  )

  const wethDeposits =
    swapper.tokenToBeneficiary === wrappedNativeTokenAddress
      ? wrappedTokenAssets.map((inputAsset) => {
          return {
            to: wrappedNativeTokenAddress,
            value: inputAsset.amountIn,
            data: getWethDepositBytes(),
          } satisfies Call
        })
      : []
  const wethWithdrawals =
    swapper.tokenToBeneficiary === ADDRESS_ZERO
      ? wrappedTokenAssets.map((inputAsset) => {
          return {
            to: wrappedNativeTokenAddress,
            value: ZERO,
            data: getWethWithdrawalBytes(inputAsset.amountIn),
          } satisfies Call
        })
      : []

  const tokenDataList = await Promise.all(
    otherTokenAssets.map(async (inputAsset) => {
      const tokenData = await getTokenData(
        chainId,
        inputAsset.token,
        readPublicClient,
      )
      return {
        address: inputAsset.token,
        amount: inputAsset.amountIn,
        ...tokenData,
      }
    }),
  )
  const outputTokenData = await getTokenData(
    chainId,
    swapper.tokenToBeneficiary,
    readPublicClient,
  )

  const tokenDataMap = tokenDataList.reduce(
    (acc, token) => {
      acc[token.address] = {
        amount: token.amount,
        decimals: token.decimals,
      }
      return acc
    },
    {} as Dictionary<{ amount: bigint; decimals: number }>,
  )

  const tokenTrades = await getSwapRoutes({
    chainId: swapper.chainId,
    sender: UNIVERSAL_SWAP_ADDRESS,
    receiver: UNIVERSAL_SWAP_ADDRESS,
    outputToken: {
      address: swapper.tokenToBeneficiary,
      decimals: outputTokenData.decimals,
    },
    inputTokens: tokenDataList,
  })

  if (!tokenTrades) throw new Error()

  const tokenCalls: Call[] = tokenTrades
    .map((trade) => {
      if (trade.tokenIn === ADDRESS_ZERO) return undefined
      const tokenData = tokenDataMap[trade.tokenIn]
      if (trade.routerType === RouterType.UniswapUniversal) {
        return {
          to: trade.tokenIn,
          value: ZERO,
          data: getTokenTransferBytes(trade.routerAddress, tokenData.amount),
        }
      } else {
        return {
          to: trade.tokenIn,
          value: ZERO,
          data: getTokenTransferApprovalBytes(trade.routerAddress, {
            decimals: tokenData.decimals,
            amount: tokenData.amount,
          }),
        }
      }
    })
    .filter((transferData) => transferData !== undefined)

  let calls: Call[] = []
  calls = calls.concat(wethDeposits)
  calls = calls.concat(wethWithdrawals)
  calls = calls.concat(tokenCalls)

  calls = calls.concat(
    tokenTrades.map((tradeData) => {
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

  return calls
}
