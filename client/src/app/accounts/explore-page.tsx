'use client'

import * as React from 'react'

import Image from 'next/image'

import AccountType from '~/components/AccountType'
import SplitsLink from '~/components/Link'
import RecentActivity from '~/components/RecentActivity'
import OneColumnLayout from '~/components/page-layouts/OneColumnLayout'
import {
  FEATURED_ACCOUNTS,
  FeaturedAccount as FeaturedAccountType,
} from '~/constants/addresses'
import { useDisplayName } from '~/hooks/useENS'

export default function Accounts(): JSX.Element {
  return (
    <OneColumnLayout>
      <div className="flex flex-col space-y-12">
        <div className="flex flex-col space-y-6">
          <div className="text-2xl font-medium md:text-3xl">
            Ways to use the protocol
          </div>
          <div className="relative flex items-stretch">
            <div className="no-scrollbar flex w-full flex-nowrap items-stretch space-x-4 overflow-x-scroll pr-10">
              {FEATURED_ACCOUNTS.map((featuredAccount, idx) => (
                <FeaturedAccount key={idx} featuredAccount={featuredAccount} />
              ))}
            </div>
            <div className="absolute right-0 h-full w-10 bg-gradient-to-l from-[#f9f9f9] dark:from-[#111111]" />
          </div>
        </div>
        <RecentActivity />
      </div>
    </OneColumnLayout>
  )
}

const FeaturedAccount = ({
  featuredAccount: {
    title,
    image,
    description,
    url,
    address,
    chainId,
    accountType,
  },
}: {
  featuredAccount: FeaturedAccountType
}): JSX.Element => {
  const displayName = useDisplayName(address, chainId)
  return (
    <div className="w-2/3 flex-shrink-0 space-y-4 rounded-xl border border-gray-100 bg-white p-6 lg:flex lg:w-1/3 lg:space-x-4 lg:space-y-0 dark:border-gray-900 dark:bg-black">
      <Image
        className="h-10 w-10 rounded-full"
        alt={`${displayName} logo`}
        src={image}
        width={40}
        height={40}
      />
      <div className="flex flex-col space-y-2">
        <div className="text-sm font-medium leading-5">{title}</div>
        <p className="flex-grow text-xs leading-relaxed text-gray-500">
          {description}{' '}
          <SplitsLink path={url} newTab underline className="inline">
            Learn more
          </SplitsLink>
        </p>
        <div>
          <SplitsLink
            path={`/accounts/${address}?chainId=${chainId}`}
            className="inline-block"
          >
            <div className="flex items-center space-x-1">
              <AccountType type={accountType} />
              <div className="text-xs">{displayName}</div>
            </div>
          </SplitsLink>
        </div>
      </div>
    </div>
  )
}
