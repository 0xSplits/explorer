import React from 'react'

import { ArrowTopRightOnSquareIcon } from '@heroicons/react/20/solid'

import EmptyState from '~/components/EmptyState'
import Link from '~/components/Link'
import { CHAIN_INFO } from '~/constants/chains'
import { useAppSelector } from '~/hooks/redux'
import { useDisplayName } from '~/hooks/useENS'
import {
  selectWeb3Chain,
  selectWeb3ConnectedAddress,
} from '~/store/splitsSlice'
import { IAddress } from '~/types'
import { getExplorerAddressLink } from '~/utils/addresses'

const AccountNotFoundPage = ({
  address,
}: {
  address: IAddress | undefined
}): JSX.Element => {
  const chain = useAppSelector(selectWeb3Chain)
  const explorerLink = chain && getExplorerAddressLink(address, chain)

  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const isConnectedOrWatchedAddress =
    address && connectedAddress && connectedAddress === address

  const displayName = useDisplayName(address, chain?.id)

  return (
    <div className={'w-full space-y-5'}>
      {isConnectedOrWatchedAddress ? (
        <EmptyState
          title={
            <div className="text-xl">
              This account hasn&apos;t used the protocol on{' '}
              {chain ? chain.name : 'current'}
            </div>
          }
        >
          <div className="leading-normal">
            {displayName} isn&apos;t linked to the protocol on the{' '}
            <span className="font-medium">
              {chain ? chain.name : 'current'} network
            </span>
            . Account details will appear here after being added to protocol
            contracts or conducting protocol-related transactions. If this seems
            incorrect, please refresh the&nbsp;page.
          </div>
          <div className="inline-block">
            {chain && explorerLink && (
              <Link
                path={explorerLink}
                newTab
                className="flex items-center rounded border border-black/10 bg-black/[1%] px-3 py-1 shadow-sm transition hover:bg-black/5 focus:outline-none dark:border-white/20 dark:bg-white/[2%] dark:hover:bg-white/10"
              >
                View on {CHAIN_INFO[chain.id].explorerName}
                <ArrowTopRightOnSquareIcon className="ml-1 w-4" />
              </Link>
            )}
          </div>
        </EmptyState>
      ) : (
        <EmptyState
          title={
            <div className="text-xl">Account not found on the protocol</div>
          }
        >
          <div>
            This account is neither a protocol contract nor user of the protocol
            on the{' '}
            <span className="font-medium">
              {chain ? chain.name : 'current'} network
            </span>
            . If this seems incorrect, please refresh the page.
          </div>
          <div className="my-4 inline-block">
            {chain && explorerLink && (
              <Link
                path={explorerLink}
                newTab
                className="flex items-center rounded border border-black/10 bg-black/[1%] px-3 py-1 shadow-sm transition hover:bg-black/5 focus:outline-none dark:border-white/20 dark:bg-white/[2%] dark:hover:bg-white/10"
              >
                View on {CHAIN_INFO[chain.id].explorerName}
                <ArrowTopRightOnSquareIcon className="ml-1 w-4" />
              </Link>
            )}
          </div>
        </EmptyState>
      )}
    </div>
  )
}

export default AccountNotFoundPage
