import React from 'react'

import { AnimatePresence, motion } from 'motion/react'

import AddressLink from '~/components/AddressLink'
import ChainLogo from '~/components/ChainLogo'
import Link from '~/components/Link'
import { SecondarySegment } from '~/components/Segment'
import SplitsAvatar from '~/components/SplitsAvatar'
import { SupportedChainId } from '~/constants/chains'
import { IAddress, IAccount } from '~/types'

export type LabelAccount = {
  chainId: SupportedChainId
  address: IAddress
  label?: string
}

export type WatchedAccount = {
  chainId: SupportedChainId
  address: IAddress
}

export const LabelValue = ({
  label,
  value,
  isUnusual,
}: {
  label: string
  value: string | JSX.Element
  isUnusual?: boolean
}) => {
  return (
    <div className="flex items-center py-0.5 text-sm">
      <div className="w-28 text-gray-500">{label}</div>
      <div className={`${isUnusual && `text-red-500`}`}>{value}</div>
    </div>
  )
}

export const LookupSection = ({
  title,
  action,
  children,
  count,
}: {
  title?: string
  action?: JSX.Element
  children: JSX.Element
  count?: number
}) => {
  return (
    <SecondarySegment
      title={title}
      titleButton={action}
      body={children}
      count={count ? `${count}` : undefined}
    />
  )
}

export const WatchedAccountDisplay = ({
  chainIds = [],
  address,
}: {
  chainIds: SupportedChainId[]
  address: IAddress
}) => {
  return (
    <div className="flex flex-row items-center justify-start gap-2 py-1">
      <SplitsAvatar address={address} chainId={chainIds[0]} />
      <AddressLink multichain address={address} chainId={chainIds[0]} />
      <ChainLogo
        chainIds={chainIds}
        expandable
        accountAddress={address}
        getExpandableLink={(linkAddress, linkChainId) =>
          `/accounts/${linkAddress}/?chainId=${linkChainId}`
        }
      />
    </div>
  )
}

export const LabelAccountDisplay = ({
  chainIds = [],
  address,
  label,
}: {
  chainIds: SupportedChainId[]
  address: IAddress
  label?: string
}) => {
  return (
    <div className="flex flex-row items-center justify-start gap-2 py-1">
      <SplitsAvatar address={address} chainId={chainIds[0]} />
      <Link path={`/accounts/${address}/?chainId=${chainIds[0]}`}>
        <a className="cursor-pointer font-medium hover:underline">{label}</a>
      </Link>
      <ChainLogo
        chainIds={chainIds}
        expandable
        accountAddress={address}
        getExpandableLink={(linkAddress, linkChainId) =>
          `/accounts/${linkAddress}/?chainId=${linkChainId}`
        }
      />
    </div>
  )
}

export function formatDatetime(dateStr: string): string {
  const date = new Date(dateStr)

  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }

  return new Intl.DateTimeFormat('en-US', options).format(date)
}

export type AggregateChainAccount = {
  address: IAddress
  chainIds: SupportedChainId[]
  label?: string
}

export function aggregateChainsByAddress(
  accounts: IAccount[],
): Record<IAddress, AggregateChainAccount> {
  const groupedAccounts: Record<IAddress, AggregateChainAccount> = {}
  accounts.forEach((account) => {
    const { address, chainId, ...chainlessAccount } = account
    if (address in groupedAccounts) {
      groupedAccounts[address].chainIds.push(chainId)
    } else {
      groupedAccounts[address] = {
        ...chainlessAccount,
        address,
        chainIds: [chainId],
      }
    }
  })
  return groupedAccounts
}

export function HighlightSearchTerm({
  searchString,
  searchTerm,
}: {
  searchString: string
  searchTerm: string
}) {
  const regex = new RegExp(`^${searchTerm}(.*)`)
  return searchString.match(regex) ? (
    <div className="font-bold">
      <span className="bg-yellow-300">{searchTerm}</span>
      {searchString.replace(regex, '$1')}
    </div>
  ) : (
    <div>{searchString}</div>
  )
}

export const FadeInCards = ({
  children,
}: {
  children: JSX.Element[] | JSX.Element
}) => {
  return (
    <div className="flex flex-col gap-4">
      <AnimatePresence>
        {React.Children.toArray(children).map((child, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 10 + 2 * index }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 1,
              delay: 0.035 * index,
              ease: [0.16, 1, 0.3, 1],
            }}
            exit={{ opacity: 0 }}
          >
            {child}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
