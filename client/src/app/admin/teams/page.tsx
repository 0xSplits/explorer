'use client'

import React from 'react'

import { UserIcon } from 'lucide-react'

import Copyable from '~/components/Copyable'
import Group from '~/components/Group'
import Link from '~/components/Link'
import PageHeader from '~/components/PageHeader'
import SplitsToggle from '~/components/SplitsToggle'
import AdminSection, {
  ItemDetailProps,
  ItemTableRowProps,
} from '~/components/admin/AdminSection'
import { SharedUserOrgData } from '~/components/admin/SharedUserOrgData'
import { FadeInCards } from '~/components/admin/utils'
import {
  formatDatetime,
  LabelAccount,
  LabelValue,
  LookupSection,
  WatchedAccount,
} from '~/components/admin/utils'
import Button from '~/components/ui/button'
import { useServerRequests } from '~/hooks/useRequests'
import { AuthOrg } from '~/types'
import { captureException } from '~/utils/errors'

type OrgDetailShape = {
  id: string
  org: AuthOrg
  labels: LabelAccount[]
  watchedAccounts: WatchedAccount[]
}

type OrgIndexShape = {
  id: string
  createdAt: string
  name: string
  numberOfUsers: number
  numberOfPasskeys: number
}

const OrgsAdmin = () => {
  return (
    <AdminSection<OrgDetailShape, OrgIndexShape>
      ItemDetail={OrgDetail}
      ItemTableRow={OrgTableRow}
      routePath="/admin/teams"
      indexItemsPath="/api/admin/orgs"
      lookupItemPath="/api/admin/lookup/org"
      tableHeaderClassName="grid-cols-7"
      indexTableHeaders={
        <>
          <div>Created At</div>
          <div className="col-span-3">Name</div>
          <div># Members</div>
          <div># Passkeys</div>
        </>
      }
      lookupFormTitle="Search Teams"
      lookupFormPlaceholder="Enter org id or name"
      noItemsText="No teams"
    />
  )
}

const OrgDetail = ({
  item,
  setLookupData,
}: ItemDetailProps<OrgDetailShape>) => {
  const { serverPutRequest } = useServerRequests()
  const { org, labels, watchedAccounts } = item

  return (
    <div className="flex flex-col space-y-4">
      <FadeInCards>
        <LookupSection>
          <>
            <PageHeader
              title={org.name}
              subtitle={<Copyable textToCopy={org.id} />}
            />
            <br />

            <LabelValue label="Personal org" value={String(org.isPersonal)} />
            <LabelValue
              label="Created at"
              value={formatDatetime(org.createdAt)}
            />
          </>
        </LookupSection>
        <LookupSection title="Org Members">
          <Group>
            {org.members.map((member) => (
              <Link
                key={member.id}
                path={`/admin/users/?id=${encodeURIComponent(member.id)}`}
              >
                <Button
                  prefix={<UserIcon />}
                  variant="tertiary"
                  alignLeft
                  fullWidth
                >
                  {member.email}
                </Button>
              </Link>
            ))}
          </Group>
        </LookupSection>
        <LookupSection title="Org access">
          <div className="flex items-center justify-between">
            <div>Beta org</div>
            <SplitsToggle
              isEnabled={org.betaAccess}
              setValue={(toggled) => {
                setLookupData((prev) => {
                  if (!prev) throw new Error('org must be set before toggling')
                  return {
                    ...prev,
                    item: {
                      ...prev.item,
                      org: { ...prev.item.org, betaAccess: toggled },
                    },
                  }
                })
                serverPutRequest({
                  path: '/api/admin/settings/org',
                  params: {
                    org_id: org.id,
                    beta_access: toggled,
                  },
                  onError: (e) => {
                    captureException(e)
                    setLookupData((prev) => {
                      if (!prev)
                        throw new Error('org must be set before toggling')
                      return {
                        ...prev,
                        item: {
                          ...prev.item,
                          org: { ...prev.item.org, betaAccess: !toggled },
                        },
                      }
                    })
                  },
                })
              }}
            />
          </div>
        </LookupSection>

        <SharedUserOrgData labels={labels} watchedAccounts={watchedAccounts} />
      </FadeInCards>
    </div>
  )
}

const OrgTableRow = ({
  item: org,
  selectItem,
}: ItemTableRowProps<OrgIndexShape>) => {
  const formattedTimestamp = new Date(org.createdAt).toLocaleDateString(
    'en-us',
    {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    },
  )

  return (
    <div className="grid grid-cols-7 items-center gap-2 p-2 text-xs transition hover:bg-black/5 dark:hover:bg-white/5">
      <div>{formattedTimestamp}</div>
      <div
        className="bold col-span-3 truncate"
        onClick={() => selectItem(org.id)}
      >
        <a className="cursor-pointer hover:underline">{org.name}</a>
      </div>
      <div>{org.numberOfUsers ?? 0}</div>
      <div>{org.numberOfPasskeys ?? 0}</div>
    </div>
  )
}

export default OrgsAdmin
