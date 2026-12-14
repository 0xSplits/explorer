'use client'

import React, { useEffect } from 'react'

import Card from '~/components/Card'
import LoadingIndicator from '~/components/LoadingIndicator'
import ActivitySection from '~/components/auth/ActivitySection'
import WatchedAccounts from '~/components/auth/WatchedAccounts'
import OneColumnLayout from '~/components/page-layouts/OneColumnLayout'
import { WATCHED_ACCOUNTS_CUSTOM_KEY } from '~/constants/splits'
import { useAppSelector } from '~/hooks/redux'
import { useNavigation } from '~/hooks/useNavigation'
import { useWatchedAddresses } from '~/hooks/utils'
import { selectAuthUser, selectIsLoadingAuthUser } from '~/store/authSlice'
import {
  selectIsLoadingAddress,
  selectIsLoadingCustomKey,
  selectWeb3ConnectedAddress,
} from '~/store/splitsSlice'

export default function Home(): JSX.Element {
  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const isLoadingAuthUser = useAppSelector(selectIsLoadingAuthUser)
  const isLoadingConnectedUser = useAppSelector((state) =>
    selectIsLoadingAddress(state, connectedAddress),
  )
  const authUser = useAppSelector(selectAuthUser)

  const watchedAddresses = useWatchedAddresses({
    includeConnectedWallet: false,
  })
  const tableAddresses = (connectedAddress ? [connectedAddress] : []).concat(
    watchedAddresses.filter((address) => address !== connectedAddress),
  )
  const isLoadingWatchedAccounts = useAppSelector((state) =>
    selectIsLoadingCustomKey(state, WATCHED_ACCOUNTS_CUSTOM_KEY),
  )
  const navigate = useNavigation()

  useEffect(() => {
    if (isLoadingAuthUser) return
    if (!connectedAddress && !authUser) {
      navigate('/accounts')
    }
  }, [connectedAddress, authUser, isLoadingAuthUser, navigate])

  const waitingForConnectedUser =
    isLoadingConnectedUser ||
    (!!connectedAddress && isLoadingConnectedUser === undefined)
  const waitingForWatchedContracts =
    waitingForConnectedUser || isLoadingWatchedAccounts

  return (
    <OneColumnLayout>
      {isLoadingAuthUser ? (
        <LoadingIndicator />
      ) : (
        <div className="flex flex-col-reverse lg:flex-row lg:space-x-8">
          <Card>
            <ActivitySection addresses={tableAddresses} />
          </Card>
          <div className="w-full pb-8 lg:w-72 lg:pb-0">
            <WatchedAccounts isLoading={waitingForWatchedContracts} />
          </div>
        </div>
      )}
    </OneColumnLayout>
  )
}
