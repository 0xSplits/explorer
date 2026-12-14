'use client'

import React, { useEffect } from 'react'

import Card from '~/components/Card'
import ActivitySection from '~/components/auth/ActivitySection'
import WatchedAccounts from '~/components/auth/WatchedAccounts'
import OneColumnLayout from '~/components/page-layouts/OneColumnLayout'
import { useAppSelector } from '~/hooks/redux'
import { useNavigation } from '~/hooks/useNavigation'
import {
  selectIsLoadingAddress,
  selectWeb3ConnectedAddress,
} from '~/store/splitsSlice'

export default function Home(): JSX.Element {
  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const isLoadingConnectedUser = useAppSelector((state) =>
    selectIsLoadingAddress(state, connectedAddress),
  )

  const navigate = useNavigation()

  // The dashboard shows the connected wallet. Without one, send people to
  // the explore page.
  useEffect(() => {
    if (!connectedAddress) {
      navigate('/accounts')
    }
  }, [connectedAddress, navigate])

  const waitingForConnectedUser =
    isLoadingConnectedUser ||
    (!!connectedAddress && isLoadingConnectedUser === undefined)

  return (
    <OneColumnLayout>
      <div className="flex flex-col-reverse lg:flex-row lg:space-x-8">
        <Card>
          <ActivitySection
            addresses={connectedAddress ? [connectedAddress] : []}
          />
        </Card>
        <div className="w-full pb-8 lg:w-72 lg:pb-0">
          <WatchedAccounts isLoading={waitingForConnectedUser} />
        </div>
      </div>
    </OneColumnLayout>
  )
}
