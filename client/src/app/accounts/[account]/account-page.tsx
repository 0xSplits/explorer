'use client'

import React, { useEffect, useMemo } from 'react'

import dynamic from 'next/dynamic'
import { mainnet } from 'viem/chains'

import LoadingIndicator from '~/components/LoadingIndicator'
import Message from '~/components/Message'
import { SecondarySegment } from '~/components/Segment'
import Header from '~/components/auth/Header'
import OneColumnLayout from '~/components/page-layouts/OneColumnLayout'
import TwoColumnLayout from '~/components/page-layouts/TwoColumnLayout'
import { useAppDispatch, useAppSelector } from '~/hooks/redux'
import { selectTokenWhitelistTokens } from '~/store/authSlice'
import {
  fetchAccountsById,
  selectAccountEvents,
  selectIsLoadingAccount,
  selectAccountLatestBlock,
  selectAccount,
  selectWeb3ConnectedAddress,
  selectWeb3Chain,
  selectHasTooManyBalances,
} from '~/store/splitsSlice'
import { IAddress } from '~/types'
import { MAX_ALCHEMY_BALANCE_FETCH_ITEMS } from '~/utils/account'
import { getAddress } from '~/utils/addresses'
import { isSplit } from '~/utils/splits'

// NOTE: options for dynamic imports needs to be object literal
const dynamicOptions = {
  loading: () => (
    <div className={'flex h-full w-full items-center'}>
      <LoadingIndicator fullScreen={false} />
    </div>
  ),
  ssr: false,
}

const DynamicSplitDetail = dynamic(
  () => import('~/components/account-detail/SplitDetail'),
  { ...dynamicOptions },
)
const DynamicUserDetail = dynamic(
  () => import('~/components/account-detail/UserDetail'),
  { ...dynamicOptions },
)
const DynamicSwapperDetail = dynamic(
  () => import('~/components/account-detail/SwapperDetail'),
  { ...dynamicOptions },
)
const DynamicWaterfallDetail = dynamic(
  () => import('~/components/account-detail/WaterfallDetail'),
  { ...dynamicOptions },
)
const DynamicVestingModuleDetail = dynamic(
  () => import('~/components/account-detail/VestingModuleDetail'),
  { ...dynamicOptions },
)
const DynamicLiquidSplitDetail = dynamic(
  () => import('~/components/account-detail/LiquidSplitDetail'),
  { ...dynamicOptions },
)
const DynamicPassThroughWalletDetail = dynamic(
  () => import('~/components/account-detail/PassThroughWalletDetail'),
  { ...dynamicOptions },
)
const DynamicDiversifierDetail = dynamic(
  () => import('~/components/account-detail/DiversifierDetail'),
  { ...dynamicOptions },
)
const DynamicAccountNotFound = dynamic(
  () => import('~/components/AccountNotFoundPage'),
  { ...dynamicOptions },
)

function Account({ params }: { params: { account: string } }) {
  const dispatch = useAppDispatch()
  const tokenWhitelist = useAppSelector(selectTokenWhitelistTokens)

  let address: IAddress
  try {
    address = getAddress(params.account)
  } catch {
    // invalid address format
    throw new Error('Invalid address format')
  }

  const chain = useAppSelector(selectWeb3Chain)
  const chainId = chain?.id ?? mainnet.id
  const account = useMemo(() => ({ address, chainId }), [address, chainId])

  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const isLoadingAccount = useAppSelector((state) =>
    selectIsLoadingAccount(state, address, chainId),
  )
  const hasTooManyBalances = useAppSelector((state) =>
    selectHasTooManyBalances(state, address, chainId),
  )
  const fullAccount = useAppSelector((state) =>
    selectAccount(state, address, chainId),
  )
  const accountEvents = useAppSelector((state) =>
    selectAccountEvents(state, address, chainId),
  )

  const isAccountFullyLoaded = !!fullAccount && !!accountEvents

  const latestBlock = useAppSelector((state) =>
    selectAccountLatestBlock(state, address, chainId),
  )

  const isWaitingOnSubgraphUpdate =
    latestBlock && (!fullAccount || fullAccount.latestBlock < latestBlock)

  useEffect(() => {
    const shouldFetchAccount =
      !isAccountFullyLoaded && isLoadingAccount === undefined

    if (shouldFetchAccount && account) {
      dispatch(
        fetchAccountsById({
          accounts: [account],
          minBlockNumber: latestBlock,
          tokenWhitelist,
          connectedAddress,
          allowMissing: false,
          // TODO: Paginate account events
          loadEventsCap: 100,
        }),
      )
    }
  }, [
    connectedAddress,
    isAccountFullyLoaded,
    isLoadingAccount,
    latestBlock,
    dispatch,
    tokenWhitelist,
    account,
    address,
  ])

  if (!address || !fullAccount || !accountEvents) {
    const stillLoading =
      address && (isLoadingAccount || isLoadingAccount === undefined)
    if (stillLoading)
      return (
        <TwoColumnLayout
          header={<Header title="Loading..." />}
          leftColumn={
            isWaitingOnSubgraphUpdate ? (
              <SecondarySegment
                title="Subgraph is indexing your changes..."
                body={
                  <div className="space-y-4">
                    <p className={'text-xs'}>
                      Your changes were saved, but it may take a few minutes for
                      them to appear. If this persists, try refreshing the page
                      or reach out in{' '}
                      <a
                        href="https://chat.splits.org/"
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-500 transition hover:underline"
                      >
                        Discord
                      </a>
                      .
                    </p>
                    <div
                      style={{ borderTopColor: 'transparent' }}
                      className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-black/5 dark:border-white/5"
                    />
                  </div>
                }
              />
            ) : (
              <div className="h-56 animate-pulse rounded bg-black/5 dark:bg-white/5" />
            )
          }
          rightColumn={
            isWaitingOnSubgraphUpdate ? (
              <></>
            ) : (
              <div className="h-32 animate-pulse rounded bg-black/5 dark:bg-white/5" />
            )
          }
        />
      )

    return (
      <OneColumnLayout narrow>
        <DynamicAccountNotFound address={address} />
      </OneColumnLayout>
    )
  }

  return (
    <div className={'w-full'}>
      {isWaitingOnSubgraphUpdate && <SubgraphUpdatingMessage />}
      {hasTooManyBalances && <TooManyBalancesMessage />}
      {isSplit(fullAccount) ? (
        <DynamicSplitDetail account={fullAccount} />
      ) : fullAccount.type === 'user' ? (
        <DynamicUserDetail account={fullAccount} />
      ) : fullAccount.type === 'vesting' ? (
        <DynamicVestingModuleDetail account={fullAccount} />
      ) : fullAccount.type === 'waterfall' ? (
        <DynamicWaterfallDetail account={fullAccount} />
      ) : fullAccount.type === 'liquidSplit' ? (
        <DynamicLiquidSplitDetail account={fullAccount} />
      ) : fullAccount.type === 'swapper' ? (
        <DynamicSwapperDetail account={fullAccount} />
      ) : fullAccount.parentEntityType === 'diversifier' ? (
        <DynamicDiversifierDetail account={fullAccount} />
      ) : (
        <DynamicPassThroughWalletDetail account={fullAccount} />
      )}
    </div>
  )
}

const TooManyBalancesMessage = () => {
  return (
    <Message variant="warning">
      <p>
        This account has too many token balances. Only displaying{' '}
        {MAX_ALCHEMY_BALANCE_FETCH_ITEMS} tokens.
      </p>
    </Message>
  )
}

const SubgraphUpdatingMessage = () => {
  return (
    <div className="flex items-start space-x-4 rounded-md bg-black/5 px-4 py-3 text-sm dark:bg-white/5">
      <p>
        The subgraph is indexing your changes. Your changes were saved, but it
        may take a few minutes for them to appear. If this persists, try
        refreshing the page or get in touch on{' '}
        <a
          href="https://chat.splits.org/"
          target="_blank"
          rel="noreferrer"
          className="text-blue-500 transition hover:underline"
        >
          Discord
        </a>
        .
      </p>
      <div
        style={{ borderTopColor: 'transparent' }}
        className="flex h-5 w-5 flex-shrink-0 animate-spin rounded-full border-2 border-gray-500"
      />
    </div>
  )
}

export default Account
