import React, { useCallback, useEffect, useRef, useState } from 'react'

import { CallData } from '@0xsplits/splits-sdk'
import { vestingFactoryAbi } from '@0xsplits/splits-sdk/constants/abi'
import {
  useCreateVestingModule as sdkCreateVestingModuleHook,
  useStartVest as sdkStartVestHook,
  useReleaseVestedFunds as sdkReleaseVestedFundsHook,
} from '@0xsplits/splits-sdk-react'
import { toast } from 'sonner'
import { decodeEventLog } from 'viem'
import { useWalletClient } from 'wagmi'

import { WalletApprovalPendingMessage } from '~/components/Toast'
import { useAppDispatch, useAppSelector } from '~/hooks/redux'
import { useEventHandlers } from '~/hooks/useEventHandler'
import { useNavigation } from '~/hooks/useNavigation'
import { useTransactionError, useTransactionPending } from '~/hooks/utils'
import {
  selectWeb3ConnectedAddress,
  selectWeb3PublicClient,
  selectWeb3SplitsClient,
  splitsActions,
} from '~/store/splitsSlice'
import { lowercaseFirstLetter } from '~/utils/display'
import { getTransactionOverrides } from '~/utils/requests'
import { sendTrackingData } from '~/utils/tracking'

export const useCreateVestingModule = (): {
  createVestingModule: (
    beneficiary: string,
    vestingPeriodSeconds: number,
  ) => Promise<void>
  isProcessing: boolean
} => {
  const appDispatch = useAppDispatch()
  const navigate = useNavigation()
  const [isProcessing, setIsProcessing] = useState(false)
  const { data: walletClient } = useWalletClient()

  const isCanceled = useRef<boolean>(false)
  useEffect(() => {
    return () => {
      isCanceled.current = true
    }
  }, [])

  const toastId = useRef<string | number>('')
  const toastMessage = 'Creating Vesting Module'
  const {
    createVestingModule: sdkCreateVestingModule,
    error,
    txHash,
  } = sdkCreateVestingModuleHook()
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

  const createVestingModule = useCallback(
    async (beneficiary: string, vestingPeriodSeconds: number) => {
      if (!walletClient) return

      toastId.current = toast.loading(
        <WalletApprovalPendingMessage message={`${toastMessage}...`} />,
      )
      setIsProcessing(true)
      try {
        const result = await sdkCreateVestingModule({
          beneficiary,
          vestingPeriodSeconds,
          transactionOverrides: getTransactionOverrides(),
        })
        const event = result?.[0]
        const decodedLog = event
          ? decodeEventLog({
              abi: vestingFactoryAbi,
              data: event.data,
              topics: event.topics,
            })
          : undefined
        const vestingModuleId = decodedLog?.args?.vestingModule

        if (event?.blockNumber && vestingModuleId) {
          sendTrackingData('createdVestingModule', {
            beneficiary,
            vestingPeriod: vestingPeriodSeconds,
          })

          appDispatch(
            splitsActions.loadingAccount({
              address: vestingModuleId,
              blockNumber: Number(event.blockNumber),
            }),
          )
          navigate(`/accounts/${vestingModuleId}`)

          toast.success('Vesting Module created!', {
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
    [walletClient, sdkCreateVestingModule, appDispatch, navigate],
  )

  return { createVestingModule, isProcessing }
}

export const useStartVest = (
  vestingModuleId: string,
): {
  startVest: (tokens: string[]) => Promise<void>
  startVestCallData: (tokens: string[]) => Promise<CallData>
  isProcessing: boolean
} => {
  const [isProcessing, setIsProcessing] = useState(false)
  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const publicClient = useAppSelector(selectWeb3PublicClient)
  const { data: walletClient } = useWalletClient()
  const { handleCreateVestingStream } = useEventHandlers()

  const splitsClient = useAppSelector(selectWeb3SplitsClient)

  const isCanceled = useRef<boolean>(false)
  useEffect(() => {
    return () => {
      isCanceled.current = true
    }
  }, [])

  const toastId = useRef<string | number>('')
  const toastMessage = 'Starting vest'
  const { startVest: sdkStartVest, error, txHash } = sdkStartVestHook()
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

  const startVest = useCallback(
    async (tokens: string[]) => {
      if (!connectedAddress) {
        toast.error('Wallet not connected')
        return
      }
      if (!publicClient || !walletClient) return

      toastId.current = toast.loading(
        <WalletApprovalPendingMessage message={`${toastMessage}...`} />,
      )
      setIsProcessing(true)
      try {
        const events = await sdkStartVest({
          vestingModuleAddress: vestingModuleId,
          tokens,
          transactionOverrides: getTransactionOverrides(),
        })
        if (events) {
          sendTrackingData('startedVest', {
            vestingModuleId,
            tokens,
          })

          handleCreateVestingStream(events)

          toast.success('Vest started!', {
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
      connectedAddress,
      walletClient,
      publicClient,
      vestingModuleId,
      handleCreateVestingStream,
      sdkStartVest,
    ],
  )

  const startVestCallData = useCallback(
    (tokens: string[]) => {
      let result
      if (splitsClient?.vesting)
        result = splitsClient.vesting.callData.startVest({
          vestingModuleAddress: vestingModuleId,
          tokens,
        })

      return result as unknown as Promise<CallData>
    },
    [vestingModuleId, splitsClient?.vesting],
  )

  return { startVest, startVestCallData, isProcessing }
}

export const useReleaseFunds = (): {
  releaseFunds: (vestingModuleId: string, streamIds: string[]) => Promise<void>
  isProcessing: boolean
} => {
  const [isProcessing, setIsProcessing] = useState(false)
  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const publicClient = useAppSelector(selectWeb3PublicClient)
  const { data: walletClient } = useWalletClient()
  const { handleVestingReleaseFunds } = useEventHandlers()

  const isCanceled = useRef<boolean>(false)
  useEffect(() => {
    return () => {
      isCanceled.current = true
    }
  }, [])

  const toastId = useRef<string | number>('')
  const toastMessage = 'Releasing funds'
  const {
    releaseVestedFunds: sdkReleaseVestedFunds,
    error,
    txHash,
  } = sdkReleaseVestedFundsHook()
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

  const releaseFunds = useCallback(
    async (vestingModuleId: string, streamIds: string[]) => {
      if (!connectedAddress) {
        toast.error('Wallet not connected')
        return
      }
      if (!publicClient || !walletClient) return

      toastId.current = toast.loading(
        <WalletApprovalPendingMessage message={`${toastMessage}...`} />,
      )
      setIsProcessing(true)
      try {
        const events = await sdkReleaseVestedFunds({
          vestingModuleAddress: vestingModuleId,
          streamIds,
          transactionOverrides: getTransactionOverrides(),
        })
        if (events) {
          sendTrackingData('startedFundsRelease', {
            vestingModuleId,
            streamIds,
          })

          handleVestingReleaseFunds(events)

          toast.success('Funds released!', {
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
      connectedAddress,
      walletClient,
      publicClient,
      handleVestingReleaseFunds,
      sdkReleaseVestedFunds,
    ],
  )

  return { releaseFunds, isProcessing }
}
