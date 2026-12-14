import { ReactNode, useCallback, useMemo, useState } from 'react'

import { useQueryClient } from '@tanstack/react-query'
import axios, { AxiosResponse } from 'axios'
import { filter, find } from 'lodash'
import { useCookies } from 'react-cookie'
import { toast, ToastT } from 'sonner'

import { CHAIN_INFO, SupportedChainId } from '~/constants/chains'
import { SPLITS_AUTH_TOKEN_COOKIE } from '~/constants/cookies'
import { useAppDispatch, useAppSelector } from '~/hooks/redux'
import { useActiveOrg, useActiveOrgId } from '~/hooks/useActiveOrg'
import useRemovedWatchedWallets from '~/hooks/useRemovedWatchedWallets'
import {
  authActions,
  selectAllWatchedAccounts,
  selectLabeledAccounts,
  selectSubscribedAccounts,
  selectTestnetMode,
  selectTokenWhitelistTokens,
  selectWatchedAccounts,
} from '~/store/authSlice'
import { ensActions } from '~/store/ensSlice'
import {
  fetchAccountsById,
  selectAccountMultichain,
  selectWeb3ConnectedAddress,
} from '~/store/splitsSlice'
import { BackendAccount, IAccount, IAccountType, IAddress } from '~/types'
import { isTestnet } from '~/utils'
import { getAddress, shortenAddress } from '~/utils/addresses'
import { AXIOS_CONFIG, getPathWithParams } from '~/utils/requests'

type ServerRequestArgs = {
  path: string
  headers?: { [key: string]: string }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onError?: (error: any) => void
  processingMessage?: string
  successMessage?: string | ReactNode
  successMessageOptions?: Omit<ToastT, 'id'>
}

type ServerPostArgs = ServerRequestArgs & {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  params?: { [key: string]: any }
}

type ServerPutArgs = ServerRequestArgs & {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  params?: { [key: string]: any }
}

type ServerGetArgs = ServerRequestArgs & {
  params?: { [key: string]: string | boolean | number }
}

type ServerDeleteArgs = ServerRequestArgs

export const useServerRequests = (): {
  serverPostRequest: <ServerResponseType>(
    args: ServerPostArgs,
  ) => Promise<AxiosResponse<ServerResponseType> | void>
  serverPutRequest: <ServerResponseType>(
    arg: ServerPutArgs,
  ) => Promise<AxiosResponse<ServerResponseType> | void>
  serverGetRequest: <ServerResponseType>(
    args: ServerGetArgs,
  ) => Promise<AxiosResponse<ServerResponseType> | void>
  serverDeleteRequest: <ServerResponseType>(
    args: ServerDeleteArgs,
  ) => Promise<AxiosResponse<ServerResponseType> | void>
  isProcessing: boolean
} => {
  const appDispatch = useAppDispatch()
  const [cookies, , removeCookie] = useCookies([SPLITS_AUTH_TOKEN_COOKIE.name])
  const authToken = cookies[SPLITS_AUTH_TOKEN_COOKIE.name]
  const [isProcessing, setIsProcessing] = useState(false)

  const config = useMemo(() => {
    return {
      ...AXIOS_CONFIG,
      ...(authToken
        ? {
            headers: {
              Authorization: authToken,
            },
          }
        : {}),
    }
  }, [authToken])

  const errorHandler = useCallback(
    (e, onError) => {
      const statusCode = e.response?.status ?? 500
      const errorMessage =
        e.response?.data?.message ?? 'Sorry, something went wrong!'

      if (statusCode === 401) {
        removeCookie(
          SPLITS_AUTH_TOKEN_COOKIE.name,
          SPLITS_AUTH_TOKEN_COOKIE.options,
        )
        appDispatch(authActions.clearAuthData())
      }

      if (onError) {
        onError(e)
      } else {
        // TODO: clean this up
        toast.error(errorMessage, {
          duration: 6000,
        })
      }
    },
    [appDispatch, removeCookie],
  )

  const serverPostRequest = useCallback(
    async <ServerResponseType>(args: ServerPostArgs) => {
      let toastId

      try {
        setIsProcessing(true)
        if (args.processingMessage) {
          toastId = toast.loading(args.processingMessage)
        }
        const result = await axios.post<ServerResponseType>(
          args.path,
          args.params,
          {
            ...config,
            headers: {
              ...config.headers,
              ...args.headers,
            },
          },
        )

        if (args.successMessage) {
          toast.success(args.successMessage, {
            id: toastId,
            duration: 4000,
            ...(args.successMessageOptions ?? {}),
          })
        } else if (toastId) {
          toast.dismiss(toastId)
        }

        return result
      } catch (e) {
        if (toastId) toast.dismiss(toastId)
        errorHandler(e, args.onError)
      } finally {
        setIsProcessing(false)
      }
    },
    [config, errorHandler],
  )

  const serverPutRequest = useCallback(
    async <ServerResponseType>(args: ServerPutArgs) => {
      let toastId

      try {
        setIsProcessing(true)
        if (args.processingMessage) {
          toastId = toast.loading(args.processingMessage)
        }
        const result = await axios.put<ServerResponseType>(
          args.path,
          args.params,
          {
            ...config,
            headers: {
              ...config.headers,
              ...args.headers,
            },
          },
        )

        if (args.successMessage) {
          toast.success(args.successMessage, {
            id: toastId,
            duration: 4000,
          })
        } else if (toastId) {
          toast.dismiss(toastId)
        }

        return result
      } catch (e) {
        if (toastId) toast.dismiss(toastId)
        errorHandler(e, args.onError)
      } finally {
        setIsProcessing(false)
      }
    },
    [config, errorHandler],
  )

  const serverGetRequest = useCallback(
    async <ServerResponseType>(args: ServerGetArgs) => {
      const pathWithParams = getPathWithParams(args.path, args.params ?? {})
      try {
        setIsProcessing(true)
        const result = await axios.get<ServerResponseType>(
          pathWithParams,
          config,
        )
        return result
      } catch (e) {
        errorHandler(e, args.onError)
      } finally {
        setIsProcessing(false)
      }
    },
    [config, errorHandler],
  )

  const serverDeleteRequest = useCallback(
    async <ServerResponseType>(args: ServerDeleteArgs) => {
      let toastId

      try {
        setIsProcessing(true)
        if (args.processingMessage) {
          toastId = toast.loading(args.processingMessage)
        }
        const result = await axios.delete<ServerResponseType>(args.path, config)

        if (args.successMessage) {
          toast.success(args.successMessage, {
            id: toastId,
            duration: 4000,
          })
        } else if (toastId) {
          toast.dismiss(toastId)
        }

        return result
      } catch (e) {
        if (toastId) toast.dismiss(toastId)
        errorHandler(e, args.onError)
      } finally {
        setIsProcessing(false)
      }
    },
    [config, errorHandler],
  )

  return {
    serverPostRequest,
    serverPutRequest,
    serverGetRequest,
    serverDeleteRequest,
    isProcessing,
  }
}

// Removes all watched backend accounts with a given address
export const useRemoveAccounts = (): {
  removeAccounts: (address: IAddress, onSuccess?: () => void) => Promise<void>
  isProcessing: boolean
} => {
  const appDispatch = useAppDispatch()
  const { serverPostRequest, isProcessing } = useServerRequests()
  const { addRemovedWallet } = useRemovedWatchedWallets()

  const { org: activeOrg } = useActiveOrg()
  const watchedAccounts = useAppSelector(selectAllWatchedAccounts)

  const removeAccounts = useCallback(
    async (address, onSuccess) => {
      await Promise.all(
        filter(watchedAccounts, { address }).map((account) => {
          return serverPostRequest({
            path: '/api/org/account/unwatch',
            params: {
              accountId: account.accountId,
              orgId: activeOrg?.id,
            },
          }).then((resp) => {
            if (resp) {
              appDispatch(
                authActions.removeWatchedAccount({
                  address,
                  chainId: account.chainId,
                }),
              )
            }
            return resp
          })
        }),
      )
        .then(() => {
          if (onSuccess) {
            onSuccess()
          }
          addRemovedWallet(address)
        })
        .catch(() => {
          toast.error('Sorry something went wrong, please try again.', {
            duration: 5000,
          })
        })
    },
    [
      addRemovedWallet,
      appDispatch,
      serverPostRequest,
      activeOrg?.id,
      watchedAccounts,
    ],
  )

  return {
    removeAccounts,
    isProcessing,
  }
}

export const useWatchAccounts = (
  address: IAddress,
): ((chainId: SupportedChainId, fromSettings?: boolean) => Promise<void>) => {
  const appDispatch = useAppDispatch()
  const { serverPostRequest } = useServerRequests()
  const { request: watchRequest } = useWatchRequest()

  const accounts = useAppSelector((state) =>
    selectAccountMultichain(state, address),
  )
  const isUser = !accounts.length || accounts[0]?.type === 'user'

  const watchedAccounts = useAppSelector(selectWatchedAccounts)
  const subscribedAccounts = useAppSelector(selectSubscribedAccounts)
  const { addRemovedWallet } = useRemovedWatchedWallets()

  const makeRequest = useCallback(
    async (chainId: SupportedChainId, fromSettings?: boolean) => {
      const watchedAccountId = watchedAccounts[chainId]?.[address]?.accountId
      const subscribedAccountId =
        subscribedAccounts[chainId]?.[address]?.accountId

      const accountId = watchedAccountId || subscribedAccountId

      if (accountId) {
        // If it's a temp id, wait until the watch request has succeeded or failed
        const isTempId = accountId.startsWith('temp')
        if (isTempId) {
          toast.error('Sorry something went wrong, please try again.', {
            duration: 5000,
          })
          return
        }

        if (isUser) {
          appDispatch(authActions.removeWatchedAccount({ address, chainId }))
        } else {
          appDispatch(authActions.removeSubscribedAccount({ address, chainId }))
        }

        const chainName = CHAIN_INFO[chainId].label

        await serverPostRequest({
          path: '/api/user/account/unwatch',
          params: {
            accountId,
          },
          successMessage: fromSettings
            ? `Removed ${chainName} from ${shortenAddress(address)}`
            : isUser
              ? `Removed ${shortenAddress(address)} from dashboard`
              : `Email notifications turned off for ${shortenAddress(address)}`,
          onError: () => {
            if (isUser)
              appDispatch(
                authActions.addWatchedAccount({
                  accountId,
                  address,
                  chainId,
                }),
              )
            else
              appDispatch(
                authActions.addSubscribedAccount({
                  accountId,
                  address,
                  chainId,
                }),
              )
          },
        })
        addRemovedWallet(address)
      } else {
        const tempAccountId = `temp-${address}`
        if (isUser)
          appDispatch(
            authActions.addWatchedAccount({
              accountId: tempAccountId,
              address,
              chainId,
            }),
          )
        else
          appDispatch(
            authActions.addSubscribedAccount({
              accountId: tempAccountId,
              address,
              chainId,
            }),
          )

        const result = await watchRequest({
          address,
          chainId,
          type: accounts ? accounts[0]?.type : undefined,
          onError: () => {
            if (isUser)
              appDispatch(
                authActions.removeWatchedAccount({ address, chainId }),
              )
            else
              appDispatch(
                authActions.removeSubscribedAccount({ address, chainId }),
              )
          },
          fromSettings,
        })
        if (result) {
          const newAccountId = result.data.account.accountId
          if (isUser)
            appDispatch(
              authActions.updateWatchedAccount({
                address,
                newAccountId,
                chainId,
              }),
            )
          else
            appDispatch(
              authActions.updateSubscribedAccount({
                address,
                newAccountId,
                chainId,
              }),
            )
        }
      }
    },
    [
      watchedAccounts,
      address,
      subscribedAccounts,
      isUser,
      serverPostRequest,
      addRemovedWallet,
      appDispatch,
      watchRequest,
      accounts,
    ],
  )

  return makeRequest
}

export const useWatchRequest = (): {
  request: ({
    address,
    chainId,
    type,
    onError,
    noSuccessToast,
    fromSettings,
  }: {
    address: string
    chainId: SupportedChainId
    type?: IAccountType['type']
    onError?: () => void
    noSuccessToast?: boolean
    fromSettings?: boolean
  }) => Promise<AxiosResponse<{
    account: BackendAccount
  }> | void>
  requestMultichain: ({
    address,
    chainIds,
    type,
    onError,
    noSuccessToast,
  }: {
    address: IAddress
    chainIds: SupportedChainId[]
    type?: IAccountType['type']
    onError?: () => void
    noSuccessToast?: boolean
  }) => Promise<void>
  isProcessing: boolean
} => {
  const { serverPostRequest, isProcessing } = useServerRequests()
  const appDispatch = useAppDispatch()
  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const tokenWhitelist = useAppSelector(selectTokenWhitelistTokens)
  const { org: activeOrg } = useActiveOrg()

  const request = useCallback(
    async ({
      address,
      chainId,
      type,
      onError,
      noSuccessToast = false,
      fromSettings = false,
    }: {
      address: string
      chainId: SupportedChainId
      type?: IAccountType['type']
      onError?: () => void
      noSuccessToast?: boolean
      fromSettings?: boolean
    }) => {
      const isUser = !type || type === 'user'

      const chainName = CHAIN_INFO[chainId].label

      const result = await serverPostRequest<{
        account: BackendAccount
      }>({
        path: '/api/org/account/watch',
        params: {
          address,
          chainId,
          orgId: activeOrg?.id,
        },
        successMessage: noSuccessToast
          ? undefined
          : fromSettings
            ? `Added ${chainName} to ${shortenAddress(address)}`
            : isUser
              ? `Added ${shortenAddress(address)} to dashboard`
              : `Email notifications turned on for ${shortenAddress(address)}`,
        onError,
      })

      return result
    },
    [activeOrg?.id, serverPostRequest],
  )

  const requestMultichain = useCallback(
    async ({
      address,
      chainIds,
      type,
      onError,
      noSuccessToast,
    }: {
      address: IAddress
      chainIds: SupportedChainId[]
      type?: IAccountType['type']
      onError?: () => void
      noSuccessToast?: boolean
    }) => {
      await Promise.all(
        chainIds.map((chainId) => {
          request({
            address,
            type,
            chainId,
            noSuccessToast,
            onError,
          }).then((result) => {
            if (result) {
              const account = { address, chainId }
              appDispatch(
                authActions.addWatchedAccount({
                  accountId: result.data.account.accountId,
                  address,
                  chainId,
                }),
              )
              appDispatch(ensActions.addEnsCall(account))
              appDispatch(ensActions.addLabelCall(account))
              appDispatch(
                fetchAccountsById({
                  accounts: [account],
                  tokenWhitelist,
                  connectedAddress,
                  allowMissing: true,
                  excludeEvents: true,
                }),
              )
            }
          })
        }),
      )
    },
    [appDispatch, connectedAddress, request, tokenWhitelist],
  )

  return {
    request,
    isProcessing,
    requestMultichain,
  }
}

export const useSetLabel = (): {
  setLabel: (
    account: IAccount,
    label: string,
    isGlobal: boolean,
    onSuccess?: () => void,
  ) => Promise<void>
  isProcessing: boolean
} => {
  const appDispatch = useAppDispatch()
  const { isProcessing, serverPostRequest } = useServerRequests()

  const orgId = useActiveOrgId()

  const setLabel = useCallback(
    async (account, label, isGlobal, onSuccess) => {
      if (!orgId) throw new Error('Org id required')

      const { address, chainId } = account

      const result = await serverPostRequest<{
        accounts: BackendAccount[]
      }>({
        path: '/api/org/account/label/set',
        params: {
          chain: chainId,
          labels: [
            {
              address,
              label,
              isGlobal,
            },
          ],
          orgId,
        },
      })
      if (result) {
        appDispatch(authActions.addLabeledAccounts(result.data.accounts))
        if (onSuccess) onSuccess()
      }
    },
    [orgId, appDispatch, serverPostRequest],
  )

  return {
    setLabel,
    isProcessing,
  }
}

export const useLabelAccounts = (): {
  setLabel: (
    address: IAddress,
    chainIds: SupportedChainId[],
    label: string,
    isGlobal: boolean,
    onSuccess?: () => void,
  ) => Promise<void>
  removeLabel: (
    address: IAddress,
    chainIds: SupportedChainId[],
    onSuccess?: () => void,
  ) => Promise<void>
  isProcessing: boolean
} => {
  const appDispatch = useAppDispatch()
  const { serverPostRequest } = useServerRequests()
  const [isProcessingRemove, setIsProcessingRemove] = useState(false)

  const orgId = useActiveOrgId()
  const labeledAccounts = useAppSelector(selectLabeledAccounts)
  const testnetMode = useAppSelector(selectTestnetMode)

  const { setLabel: set } = useSetLabel()
  const [isProcessingSet, setIsProcessingSet] = useState(false)

  const setLabel = useCallback(
    async (
      address: IAddress,
      chainIds: SupportedChainId[],
      label: string,
      isGlobal: boolean,
      onSuccess?: () => void,
    ) => {
      setIsProcessingSet(true)

      // TODO: multichain support, make this a single request with multiple accountIds
      await Promise.all(
        chainIds.map((chainId) => {
          set({ chainId, address }, label, isGlobal)
        }),
      )
        .then(() => onSuccess && onSuccess())
        .finally(() => setIsProcessingSet(false))
    },
    [set],
  )

  const removeLabel = useCallback(
    async (
      address: IAddress,
      chainIds: SupportedChainId[],
      onSuccess?: () => void,
    ) => {
      if (!orgId) throw new Error('Org id required')
      setIsProcessingRemove(true)
      const labeledAccountData = Object.values(labeledAccounts)
        .flatMap((accounts) => Object.values(accounts))
        .filter(
          (account) => getAddress(account.address) === getAddress(address),
        )
        .filter(({ chainId }) => isTestnet(chainId) === testnetMode)

      await Promise.all(
        chainIds.map(async (chainId) => {
          const labeledAccount = find(labeledAccountData, { chainId })
          if (!labeledAccount) return Promise.resolve()

          // TODO: multichain support, make this a single request with multiple accountIds
          await serverPostRequest({
            path: '/api/org/account/label/remove',
            params: {
              orgId,
              accountId: labeledAccount.accountId,
            },
          }).then((result) => {
            if (result) {
              appDispatch(
                authActions.removeLabeledAccount({ chainId, address }),
              )
            }
          })
        }),
      )
        .then(() => onSuccess && onSuccess())
        .finally(() => setIsProcessingRemove(false))
    },
    [orgId, labeledAccounts, testnetMode, serverPostRequest, appDispatch],
  )

  return {
    setLabel,
    removeLabel,
    isProcessing: isProcessingSet || isProcessingRemove,
  }
}

export const useGlobalLabels = (): {
  getGlobalLabels: (
    accounts: IAccount[],
  ) => Promise<{ account: IAccount; label: string }[]>
  isProcessing: boolean
} => {
  const { isProcessing, serverGetRequest } = useServerRequests()

  const getGlobalLabels = useCallback(
    async (accounts: IAccount[]) => {
      const accountsByChainId = accounts.reduce(
        (acc, account) => {
          if (!acc[account.chainId]) {
            acc[account.chainId] = []
          }
          acc[account.chainId].push(account)
          return acc
        },
        {} as { [chainId: string]: IAccount[] },
      )

      const accountLabels: { account: IAccount; label: string }[] = (
        await Promise.all(
          Object.values(accountsByChainId).flatMap(async (accounts) => {
            const chainId = accounts[0].chainId

            const result = await serverGetRequest<{
              labels: {
                address: IAddress
                label: string
              }[]
            }>({
              path: '/api/public/labels',
              params: {
                chain: chainId,
                addresses: accounts.map((a) => a.address).join('::'),
              },
            })
            const labels = result?.data.labels ?? []
            return labels.map(({ label, address }) => ({
              account: { chainId, address },
              label,
            }))
          }),
        )
      ).flat()

      return accountLabels
    },
    [serverGetRequest],
  )

  return {
    getGlobalLabels,
    isProcessing,
  }
}

export const useClearAuth = (): (() => void) => {
  const appDispatch = useAppDispatch()
  const [, , removeCookie] = useCookies([SPLITS_AUTH_TOKEN_COOKIE.name])

  const queryClient = useQueryClient()

  const clearAccount = useCallback(() => {
    appDispatch(authActions.clearAuthData())
    removeCookie(
      SPLITS_AUTH_TOKEN_COOKIE.name,
      SPLITS_AUTH_TOKEN_COOKIE.options,
    )
    queryClient.clear()
  }, [appDispatch, removeCookie, queryClient])

  return clearAccount
}

export type GlobalLabel = {
  currentLabel?: string
  currentLabelGlobalId?: string
  address: IAddress
  orgId: string
  accountId: string
  label: string
  email?: string
  globalLabelId: string
  chainId: SupportedChainId
}
export type ApprovedGlobalLabel = GlobalLabel & {
  email: string
  updatedAt: string
  chainId: SupportedChainId
}

type GetPendingLabels = (cursor?: string) => Promise<{
  labels: GlobalLabel[]
  cursor?: string
}>

export const useAdminLabels = (): {
  getPendingLabels: GetPendingLabels
  getApprovedLabels: (updatedAtCursor?: string) => Promise<{
    labels: ApprovedGlobalLabel[]
    updatedAtCursor: string | undefined
  }>
  approveLabel: (globalLabel: GlobalLabel) => Promise<string[] | undefined>
  rejectLabel: (globalLabelId: string) => Promise<string[] | undefined>
  isProcessing: boolean
} => {
  const { isProcessing, serverGetRequest, serverPostRequest } =
    useServerRequests()

  const getPendingLabels: GetPendingLabels = useCallback(
    async (cursor?: string) => {
      const result = await serverGetRequest<{
        labels: GlobalLabel[]
        cursor: string
      }>({
        path: '/api/admin/global_labels/pending',
        params: cursor
          ? {
              cursor,
            }
          : {},
      })

      return {
        labels: result?.data.labels ?? [],
        cursor: result?.data.cursor,
      }
    },
    [serverGetRequest],
  )

  const getApprovedLabels = useCallback(
    async (updatedAtCursor) => {
      const result = await serverGetRequest<{
        labels: ApprovedGlobalLabel[]
        updatedAtCursor: string
      }>({
        path: '/api/admin/global_labels/approved',
        params: {
          ...(updatedAtCursor
            ? {
                updatedAtCursor,
              }
            : {}),
        },
      })

      return {
        labels: result?.data.labels ?? [],
        updatedAtCursor: result?.data.updatedAtCursor,
      }
    },
    [serverGetRequest],
  )

  const approveLabel = useCallback(
    async (globalLabel: GlobalLabel) => {
      const result = await serverPostRequest<{
        globalLabelIds: string[]
      }>({
        path: '/api/admin/global_labels/approve',
        params: {
          globalLabels: [
            {
              globalLabelId: globalLabel.globalLabelId,
              currentLabelId: globalLabel.currentLabelGlobalId,
            },
          ],
        },
      })

      return result?.data.globalLabelIds
    },
    [serverPostRequest],
  )

  const rejectLabel = useCallback(
    async (globalLabelId) => {
      const result = await serverPostRequest<{
        globalLabelIds: string[]
      }>({
        path: '/api/admin/global_labels/reject',
        params: {
          globalLabelIds: [globalLabelId],
        },
      })

      return result?.data.globalLabelIds
    },
    [serverPostRequest],
  )

  return {
    getPendingLabels,
    getApprovedLabels,
    approveLabel,
    rejectLabel,
    isProcessing,
  }
}

export const useAdminIndexItems = <
  IndexItemShape extends Record<string, unknown>,
>(
  indexItemsPath: string,
): {
  getItems: (cursor?: string) => Promise<{
    items: IndexItemShape[]
    cursor: string | undefined
  }>
  isProcessing: boolean
} => {
  const { isProcessing, serverGetRequest } = useServerRequests()

  const getItems = useCallback(
    async (cursor) => {
      const result = await serverGetRequest<{
        items: IndexItemShape[]
        cursor: string
      }>({
        path: indexItemsPath,
        params: {
          ...(cursor
            ? {
                cursor,
              }
            : {}),
        },
      })

      return {
        items: result?.data.items ?? [],
        cursor: result?.data.cursor,
      }
    },
    [serverGetRequest, indexItemsPath],
  )

  return {
    getItems,
    isProcessing,
  }
}
