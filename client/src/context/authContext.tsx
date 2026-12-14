'use client'

import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'

import { useSplitsClient } from '@0xsplits/splits-sdk-react'
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline'
import { usePathname, useSearchParams } from 'next/navigation'
import { useCookies } from 'react-cookie'
import { useLocalStorage } from 'react-use'
import { toast } from 'sonner'
import {
  useAccount,
  useConnect,
  useDisconnect,
  usePublicClient,
  Connector,
  useWalletClient,
} from 'wagmi'
import { mainnet } from 'wagmi/chains'

import EmptyState from '~/components/EmptyState'
import LoadingIndicator from '~/components/LoadingIndicator'
import { NetworkDropdown } from '~/components/auth/AccountMenu'
import { CHAIN_INFO, SupportedChain } from '~/constants/chains'
import {
  SPLITS_ACTIVE_ORG_COOKIE,
  SPLITS_AUTH_TOKEN_COOKIE,
} from '~/constants/cookies'
import { WATCHED_ACCOUNTS_CUSTOM_KEY } from '~/constants/splits'
import { useAppDispatch, useAppSelector } from '~/hooks/redux'
import { useActiveOrg } from '~/hooks/useActiveOrg'
import { useAutoConnect } from '~/hooks/useAutoConnect'
import { useNavigation } from '~/hooks/useNavigation'
import { useNetworkMatch } from '~/hooks/useNetworkMatch'
import useRemovedWatchedWallets from '~/hooks/useRemovedWatchedWallets'
import { useServerRequests, useWatchRequest } from '~/hooks/useRequests'
import { useAllChainIds, useWatchedAddresses } from '~/hooks/utils'
import {
  authActions,
  selectAllWatchedAccounts,
  selectAuthUser,
  selectTestnetModeInit,
  selectTokenWhitelistTokens,
} from '~/store/authSlice'
import {
  selectWeb3Chain,
  selectWeb3ConnectedAddress,
  selectWeb3ConnectedChain,
  selectWeb3WalletClient,
  selectWeb3SplitsClient,
  splitsActions,
  selectIsLoadingCustomKey,
  fetchAccountsById,
} from '~/store/splitsSlice'
import { AuthData } from '~/types'
import { isSupportedChainId } from '~/utils'
import { shortenAddress } from '~/utils/addresses'
import { captureException } from '~/utils/errors'
import {
  isSplitsEmail,
  sendTrackingData,
  setTrackingUserProperties,
} from '~/utils/tracking'

const apiConfig = {
  apiKey: '1', // this is just a placeholder
  serverURL: `${process.env.SERVER_ORIGIN}/api/public/graphql`,
}

type LoginModalState = boolean
type GlobalModalState = { isOpen: boolean; content: ReactNode }

type IAuthContext = {
  loginModalState: LoginModalState
  setLoginModalState: (state: LoginModalState) => void
  globalModalState: GlobalModalState
  setGlobalModalState: (state: GlobalModalState) => void
  disconnectWallet: () => void
  hasAttemptedAutoConnect: boolean
  setHasAttemptedAutoConnect: (hasAttempted: boolean) => void
}

export const AuthContext = createContext<IAuthContext | undefined>(undefined)

export default function AuthContextComp({
  children,
}: {
  children: ReactNode
}): JSX.Element {
  const appDispatch = useAppDispatch()
  const { serverGetRequest } = useServerRequests()

  // NOTE: NEED to grab the active org cookie directly here, DO NOT use
  // useActiveOrgId since that returns undefined if the user is not authed.
  // We need the saved org id here for an unauthed user
  const [cookies, , removeCookie] = useCookies([
    SPLITS_AUTH_TOKEN_COOKIE.name,
    SPLITS_ACTIVE_ORG_COOKIE.name,
  ])
  const authToken = cookies[SPLITS_AUTH_TOKEN_COOKIE.name]
  const activeOrgId = cookies[SPLITS_ACTIVE_ORG_COOKIE.name]

  const [hasLoadedDashboard, setHasLoadedDashboard] = useState(false)

  const {
    address: wagmiAccount,
    chain: wagmiChain,
    connector: wagmiConnector,
    isConnecting,
    isReconnecting,
    status: wagmiStatus,
  } = useAccount()

  useEffect(() => {
    if (wagmiStatus === 'connected') {
      setTrackingUserProperties({
        walletConnected: true,
        wallet: wagmiConnector.id,
      })
    } else if (wagmiStatus === 'disconnected') {
      setTrackingUserProperties({
        walletConnected: false,
        wallet: 'undefined', // This is a string on purpose, otherwise amplitude just ignores it
      })
    }
  }, [wagmiStatus, wagmiConnector?.id])

  const isLoading =
    wagmiStatus === 'reconnecting' || wagmiStatus === 'connecting'
  const { connect } = useConnect()
  const { disconnect } = useDisconnect()

  const searchParams = useSearchParams()
  const chainIdParam = searchParams?.get('chainId')
  const routerChain = chainIdParam
    ? CHAIN_INFO[parseInt(chainIdParam)]?.viemChain
    : mainnet

  const publicClient = usePublicClient({
    chainId: routerChain?.id,
  })
  const wagmiPublicClient = usePublicClient({
    chainId: wagmiChain ? wagmiChain.id : mainnet.id,
  })
  const { data: wagmiWalletClient } = useWalletClient()
  const { requestMultichain: watchRequestMultichain } = useWatchRequest()

  const authUser = useAppSelector(selectAuthUser)
  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const chain = useAppSelector(selectWeb3Chain)
  const connectedChain = useAppSelector(selectWeb3ConnectedChain)
  const walletClient = useAppSelector(selectWeb3WalletClient)
  const savedSplitsClient = useAppSelector(selectWeb3SplitsClient)
  const navigate = useNavigation()
  const pathname = usePathname()
  const testnetMode = useAppSelector(selectTestnetModeInit)
  const [testnetModeLocal, setTestnetModeLocal] = useLocalStorage<boolean>(
    'splits.testnetMode',
    false,
  )

  useEffect(() => {
    if (testnetMode !== undefined) {
      setTestnetModeLocal(testnetMode)
    }
  }, [setTestnetModeLocal, testnetMode])

  const watchedAddresses = useWatchedAddresses({
    includeConnectedWallet: false,
  })

  const [loginModalState, setLoginModalState] = useState<LoginModalState>(false)
  const [globalModalState, setGlobalModalState] = useState<GlobalModalState>({
    isOpen: false,
    content: null,
  })
  const [hasAttemptedAutoConnect, setHasAttemptedAutoConnect] = useState(false)

  const splitsClient = useSplitsClient({
    chainId:
      wagmiChain && isSupportedChainId(wagmiChain.id)
        ? wagmiChain.id
        : mainnet.id,
    publicClient: wagmiPublicClient,
    walletClient: wagmiWalletClient ? wagmiWalletClient : undefined,
    apiConfig,
  })

  const tokenWhitelist = useAppSelector(selectTokenWhitelistTokens)
  const watchedAccounts = useAppSelector(selectAllWatchedAccounts)
  const isLoadingWatchedAccounts = useAppSelector((state) =>
    selectIsLoadingCustomKey(state, WATCHED_ACCOUNTS_CUSTOM_KEY),
  )

  // Load watched accounts
  useEffect(() => {
    let isCanceled = false
    ;(async () => {
      if ((connectedAddress || authUser) && !isLoadingWatchedAccounts) {
        try {
          if (watchedAccounts.length > 0) {
            appDispatch(
              fetchAccountsById({
                accounts: watchedAccounts,
                tokenWhitelist,
                connectedAddress,
                customKey: WATCHED_ACCOUNTS_CUSTOM_KEY,
                allowMissing: true,
                excludeEvents: true,
              }),
            )
          }
        } catch (e) {
          captureException(e)
          if (isCanceled) return
          toast.error('Error loading dashboard accounts')
        }
      }
    })()
    return () => {
      isCanceled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appDispatch, connectedAddress, authUser, testnetMode])

  // Considers testnetmode
  const contextChainIds = useAllChainIds()

  const { removedWallets } = useRemovedWatchedWallets()

  // auto-watch connected wallet if authed and no watched addresses
  useEffect(() => {
    async function watchConnectedWallet() {
      if (
        connectedAddress &&
        authUser &&
        watchedAddresses.length === 0 &&
        !removedWallets.includes(connectedAddress)
      ) {
        await watchRequestMultichain({
          address: connectedAddress,
          chainIds: contextChainIds,
          type: 'user',
          noSuccessToast: true,
        })
        toast.success(`Added ${shortenAddress(connectedAddress)} to dashboard`)
      }
    }
    watchConnectedWallet()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    appDispatch,
    authUser,
    connectedAddress,
    watchRequestMultichain,
    contextChainIds,
  ])

  const connectWallet = useCallback(
    (connector: Connector) => {
      connect({
        connector,
      })
    },
    [connect],
  )

  const abortAutoConnect = useAutoConnect({
    connectWallet,
    hasAttemptedAutoConnect,
    setHasAttemptedAutoConnect,
  })
  // Need to match the app network and connected network for Safe app
  useNetworkMatch()

  const disconnectWallet = useCallback(() => {
    setTrackingUserProperties({
      walletConnected: false,
      wallet: 'undefined', // This is a string on purpose, otherwise amplitude just ignores it
    })
    disconnect()
  }, [disconnect])

  useEffect(() => {
    if (
      ((!isConnecting && !isLoading) || abortAutoConnect) &&
      !isReconnecting &&
      hasAttemptedAutoConnect
    ) {
      const walletClientNeedsUpdating =
        (walletClient && !wagmiWalletClient) ||
        (!walletClient && wagmiWalletClient) ||
        (walletClient &&
          wagmiWalletClient &&
          walletClient !== wagmiWalletClient) ||
        (walletClient &&
          splitsClient?._walletClient !== savedSplitsClient?._walletClient)
      if (!chain || chain?.id !== routerChain?.id) {
        appDispatch(
          splitsActions.loadWeb3({
            ...(isSupportedChainId(routerChain?.id) && {
              chain: routerChain as SupportedChain,
              connectedChain: wagmiChain,
              splitsClient,
            }),
            connectedAddress: wagmiAccount,
            publicClient,
            walletClient: wagmiWalletClient ? wagmiWalletClient : undefined,
          }),
        )
      } else if (
        (connectedAddress !== wagmiAccount || walletClientNeedsUpdating) &&
        !isConnecting &&
        !isLoading
      ) {
        appDispatch(
          splitsActions.updateAccount({
            connectedAddress: wagmiAccount,
            splitsClient,
            walletClient: wagmiWalletClient ? wagmiWalletClient : undefined,
          }),
        )
        if (wagmiAccount && pathname === '/accounts/') {
          navigate('/')
        }
      } else if (connectedChain?.id !== wagmiChain?.id) {
        appDispatch(splitsActions.updateConnectedChain(wagmiChain))
      }
    }
  }, [
    appDispatch,
    chain,
    connectedChain?.id,
    wagmiChain,
    connectedAddress,
    wagmiAccount,
    publicClient,
    isConnecting,
    isReconnecting,
    isLoading,
    hasAttemptedAutoConnect,
    routerChain,
    walletClient,
    splitsClient,
    savedSplitsClient?._walletClient,
    wagmiWalletClient,
    abortAutoConnect,
    navigate,
    pathname,
  ])

  // Set chain id as user property for tracking
  useEffect(() => {
    if (routerChain?.id) {
      setTrackingUserProperties({
        chainId: routerChain.id,
      })
    } else {
      setTrackingUserProperties({
        chainId: 'undefined',
      })
    }

    if (wagmiChain?.id) {
      setTrackingUserProperties({
        connectedChainId: wagmiChain.id,
      })

      if (!isSupportedChainId(wagmiChain.id)) {
        sendTrackingData('unsupportedNetwork', {
          chainId: wagmiChain.id,
        })
      }
    } else {
      setTrackingUserProperties({
        connectedChainId: 'undefined',
      })
    }
  }, [routerChain?.id, wagmiChain?.id])

  const { isLoading: isActiveOrgLoading } = useActiveOrg()

  useEffect(() => {
    let isCanceled = false

    const fetchDashboard = async (orgId?: string) => {
      const dashboardParams = {
        ...(orgId !== undefined
          ? {
              orgId,
            }
          : {}),
      }

      const result = await serverGetRequest<AuthData>({
        path: '/api/user/dashboard',
        params: dashboardParams,
        onError: (error) => {
          if (error.response?.status === 403) {
            // We passed an org id the current user does not have access to.
            // Clear it and remake the request so it will load their personal org.
            removeCookie(
              SPLITS_ACTIVE_ORG_COOKIE.name,
              SPLITS_ACTIVE_ORG_COOKIE.options,
            )
            fetchDashboard()
            return
          }
          appDispatch(authActions.setIsLoadingAuthUser(false))
        },
      })

      if (isCanceled) return

      if (result) {
        appDispatch(
          authActions.setAuthData({
            authData: result.data,
            testnetMode: testnetModeLocal,
          }),
        )
        setTrackingUserProperties({
          userId: result.data.user.id,
          isTestUser: isSplitsEmail(result.data.user.email),
        })
      }
      setHasLoadedDashboard(true)
    }

    if (!chain) return
    if (authToken) {
      fetchDashboard(activeOrgId)
    } else {
      setHasLoadedDashboard(true)
      setTrackingUserProperties({
        userId: 'undefined',
        isTestUser: false,
      })
    }

    return () => {
      isCanceled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeOrgId, authToken, chain?.id, appDispatch, serverGetRequest])

  if (!routerChain) {
    return (
      <EmptyState
        fullScreen
        icon={<ExclamationTriangleIcon className="h-8 w-8 text-red-400" />}
        title={
          <div className="text-2xl">
            Unsupported Network: {' (' + chainIdParam + ')'}
          </div>
        }
      >
        <div className="flex flex-col items-center">
          <div className="mb-4">Please use a supported network: </div>

          <NetworkDropdown currentChainId={0} listOpening="bottom" />
        </div>
      </EmptyState>
    )
  }

  if (!hasLoadedDashboard) return <LoadingIndicator />

  if (isActiveOrgLoading) {
    return <LoadingIndicator />
  }

  return (
    <AuthContext.Provider
      value={{
        loginModalState,
        hasAttemptedAutoConnect,
        setLoginModalState,
        disconnectWallet,
        setHasAttemptedAutoConnect,
        globalModalState,
        setGlobalModalState,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth: () => IAuthContext = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be within AuthProvider')

  return context
}
