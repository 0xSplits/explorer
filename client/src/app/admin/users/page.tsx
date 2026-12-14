'use client'

import React from 'react'

import { BuildingLibraryIcon } from '@heroicons/react/24/outline'
import { toast } from 'sonner'

import Copyable from '~/components/Copyable'
import EmptyState from '~/components/EmptyState'
import Group from '~/components/Group'
import Link from '~/components/Link'
import PageHeader from '~/components/PageHeader'
import SplitsToggle from '~/components/SplitsToggle'
import StatusPill from '~/components/StatusPill'
import AdminSection, {
  ItemDetailProps,
  ItemTableRowProps,
} from '~/components/admin/AdminSection'
import SharedUserOrgData from '~/components/admin/SharedUserOrgData'
import {
  FadeInCards,
  formatDatetime,
  LabelAccount,
  LabelValue,
  LookupSection,
  WatchedAccount,
} from '~/components/admin/utils'
import Button from '~/components/ui/button'
import { useServerRequests } from '~/hooks/useRequests'
import { AuthUser, BackendPasskey } from '~/types'

type UserDetailShape = {
  id: string
  user: AuthUser
  personalOrg: {
    id: string
    betaAccess: boolean
  }
  teamOrgs: {
    id: string
    name: string
    betaAccess: boolean
  }[]
  labels: LabelAccount[]
  watchedAccounts: WatchedAccount[]
  passkeys: BackendPasskey[]
}

type UserIndexShape = {
  id: string
  createdAt: string
  email: string
  numberOfWatchedAccounts: number
  numberOfWatchedChains: number
  numberOfWatchedAddresses: number
  numberOfLabeledAccounts: number
  numberOfPublicLabeledAccounts: number
  numberOfTags: number
  numberOfTaggedAccounts: number
  numberOfPasskeys: number
  numberOfStatements: number
}

const UsersAdmin = () => {
  return (
    <AdminSection<UserDetailShape, UserIndexShape>
      ItemDetail={UserDetail}
      ItemTableRow={UserTableRow}
      routePath="/admin/users"
      indexItemsPath="/api/admin/users"
      lookupItemPath="/api/admin/lookup/user"
      tableHeaderClassName="grid-cols-13"
      indexTableHeaders={
        <>
          <div>Created At</div>
          <div className="col-span-3">Email</div>
          <div># Watched Accounts</div>
          <div># Unique Networks</div>
          <div># Watched Addresses</div>
          <div># Names</div>
          <div># Public Names</div>
          <div># Tags</div>
          <div># Tagged Accounts</div>
          <div># Passkeys</div>
          <div># Statements</div>
        </>
      }
      lookupFormTitle="User Lookup"
      lookupFormPlaceholder="Enter user id or email"
      noItemsText="No users"
    />
  )
}

const UserDetail = ({
  item,
  setLookupData,
}: ItemDetailProps<UserDetailShape>) => {
  const {
    user,
    teamOrgs,
    passkeys,
    watchedAccounts,
    labels,
    personalOrg: org,
  } = item
  const { serverPutRequest } = useServerRequests()

  return (
    <FadeInCards>
      <LookupSection>
        <>
          <PageHeader
            title={user.email}
            subtitle={<Copyable textToCopy={user.email} />}
          />
          <br />

          <LabelValue
            label="Created at"
            value={formatDatetime(user.createdAt)}
          />
          <LabelValue
            label="Last seen"
            value={formatDatetime(user.lastSeen)}
            isUnusual={user.createdAt === user.lastSeen}
          />
          <LabelValue
            label="Notifications"
            value={
              user.notificationsEnabled ? (
                <StatusPill variant="complete" text="On" />
              ) : (
                <StatusPill variant="danger" text="Off" />
              )
            }
            isUnusual={!user.notificationsEnabled}
          />
        </>
      </LookupSection>
      <LookupSection title="Personal org">
        <div className="flex justify-between">
          <div>Beta access</div>
          <div>
            <SplitsToggle
              isEnabled={org.betaAccess}
              setValue={(toggled) => {
                setLookupData((prev) => {
                  if (!prev) throw new Error('user must be set before toggling')
                  return {
                    ...prev,
                    item: {
                      ...prev.item,
                      personalOrg: {
                        ...prev.item.personalOrg,
                        betaAccess: toggled,
                      },
                    },
                  }
                })
                serverPutRequest({
                  path: '/api/admin/settings/org',
                  params: {
                    org_id: org.id,
                    beta_access: toggled,
                  },
                  onError: () => {
                    setLookupData((prev) => {
                      if (!prev)
                        throw new Error('org must be set before toggling')
                      return {
                        ...prev,
                        item: {
                          ...prev.item,
                          personalOrg: {
                            ...prev.item.personalOrg,
                            betaAccess: !toggled,
                          },
                        },
                      }
                    })
                    toast.error('Error setting beta access on org!')
                  },
                })
              }}
            />
          </div>
        </div>
      </LookupSection>

      <LookupSection title="Team orgs" count={teamOrgs.length}>
        {teamOrgs.length > 0 ? (
          <Group>
            {teamOrgs.map((org) => (
              <Link
                key={org.id}
                path={`/admin/teams/?id=${encodeURIComponent(org.id)}`}
              >
                <Button
                  prefix={<BuildingLibraryIcon />}
                  variant="tertiary"
                  alignLeft
                  fullWidth
                >
                  {org.name}
                  {org.betaAccess && <span> - BETA ORG</span>}
                </Button>
              </Link>
            ))}
          </Group>
        ) : (
          <EmptyState>No team orgs</EmptyState>
        )}
      </LookupSection>
      <LookupSection title={`Passkeys`} count={passkeys.length}>
        {passkeys.length > 0 ? (
          <ul>
            {passkeys.map((passkey) => (
              <li key={passkey.id}>
                <span>{passkey.name}</span>
                <span className="text-gray-400">
                  {' '}
                  {formatDatetime(passkey.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState>No passkeys</EmptyState>
        )}
      </LookupSection>

      <SharedUserOrgData labels={labels} watchedAccounts={watchedAccounts} />
    </FadeInCards>
  )
}

const UserTableRow = ({
  item: user,
  selectItem,
}: ItemTableRowProps<UserIndexShape>) => {
  const formattedTimestamp = new Date(user.createdAt).toLocaleDateString(
    'en-us',
    {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    },
  )

  return (
    <div className="grid grid-cols-13 items-center gap-2 p-2 text-xs transition hover:bg-black/5 dark:hover:bg-white/5">
      <div>{formattedTimestamp}</div>
      <div
        className="col-span-3 truncate"
        onClick={() => selectItem(user.email)}
      >
        <a className="cursor-pointer hover:underline">{user.email}</a>
      </div>
      <div>{user.numberOfWatchedAccounts ?? 0}</div>
      <div>{user.numberOfWatchedChains ?? 0}</div>
      <div>{user.numberOfWatchedAddresses ?? 0}</div>
      <div>{user.numberOfLabeledAccounts ?? 0}</div>
      <div>{user.numberOfPublicLabeledAccounts ?? 0}</div>
      <div>{user.numberOfTags ?? 0}</div>
      <div>{user.numberOfTaggedAccounts ?? 0}</div>
      <div>{user.numberOfPasskeys ?? 0}</div>
      <div>{user.numberOfStatements ?? 0}</div>
    </div>
  )
}

export default UsersAdmin
