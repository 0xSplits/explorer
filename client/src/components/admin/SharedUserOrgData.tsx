'use client'

import React from 'react'

import EmptyState from '~/components/EmptyState'
import {
  LabelAccountDisplay,
  LookupSection,
  WatchedAccountDisplay,
  aggregateChainsByAddress,
  LabelAccount,
  WatchedAccount,
} from '~/components/admin/utils'
import { IAddress } from '~/types'

export const SharedUserOrgData = ({
  labels,
  watchedAccounts,
}: {
  labels: LabelAccount[]
  watchedAccounts: WatchedAccount[]
}) => {
  const watchedAccountsGrouped = aggregateChainsByAddress(watchedAccounts)
  const labelsGrouped = aggregateChainsByAddress(labels)
  return (
    <div className="flex flex-col space-y-4">
      <LookupSection
        title="Watched accounts"
        count={Object.keys(watchedAccountsGrouped).length}
      >
        {watchedAccounts.length > 0 ? (
          <>
            {Object.keys(watchedAccountsGrouped).map((address) => {
              return (
                <WatchedAccountDisplay
                  key={address}
                  chainIds={
                    watchedAccountsGrouped[address as IAddress].chainIds
                  }
                  address={address as IAddress}
                />
              )
            })}
          </>
        ) : (
          <EmptyState>No watched accounts</EmptyState>
        )}
      </LookupSection>
      <LookupSection title="Names" count={labels.length}>
        {labels.length > 0 ? (
          <>
            {Object.values(labelsGrouped).map((labelData) => (
              <LabelAccountDisplay
                key={labelData.address}
                chainIds={labelData.chainIds}
                address={labelData.address}
                label={labelData.label}
              />
            ))}
          </>
        ) : (
          <EmptyState>No labels</EmptyState>
        )}
      </LookupSection>
    </div>
  )
}

export default SharedUserOrgData
