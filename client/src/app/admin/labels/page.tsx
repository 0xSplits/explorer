'use client'

import React, { useCallback, useEffect, useState } from 'react'

import { ArrowRightIcon } from '@heroicons/react/20/solid'
import { uniqBy } from 'lodash'
import { SubmitHandler, useForm } from 'react-hook-form'
import InfiniteScroll from 'react-infinite-scroll-component'
import { toast } from 'sonner'

import AddressLink from '~/components/AddressLink'
import ChainLogo from '~/components/ChainLogo'
import Link from '~/components/Link'
import LoadingIndicator from '~/components/LoadingIndicator'
import LoadingSpinner from '~/components/LoadingSpinner'
import SplitsAvatar from '~/components/SplitsAvatar'
import LookupForm from '~/components/admin/LookupForm'
import ProgressiveBackButton from '~/components/admin/ProgressiveBackButton'
import { HighlightSearchTerm, LookupSection } from '~/components/admin/utils'
import OneColumnLayout from '~/components/page-layouts/OneColumnLayout'
import Button from '~/components/ui/button'
import { Tabs, TabsContent } from '~/components/ui/tabs'
import { SupportedChainId } from '~/constants/chains'
import { useAppSelector } from '~/hooks/redux'
import {
  GlobalLabel,
  ApprovedGlobalLabel,
  useAdminLabels,
  useServerRequests,
} from '~/hooks/useRequests'
import { selectAuthUser } from '~/store/authSlice'
import { selectWeb3Chain } from '~/store/splitsSlice'
import { IAddress } from '~/types'

const AdminLabels = (): JSX.Element => {
  const authUser = useAppSelector(selectAuthUser)

  if (!authUser || !authUser.isSplitsAdmin) {
    return (
      <div className="text-center dark:text-white">
        Invalid access to view this page
      </div>
    )
  }

  return <GlobalLabelSearch />
}

type GlobalLabelLookupForm = {
  address: string
}

const GlobalLabelSearch = () => {
  const chain = useAppSelector(selectWeb3Chain)
  const [globalLabels, setGlobalLabels] = useState<GlobalLabel[]>()
  const { isProcessing: isRejectingLabel, rejectLabel } = useAdminLabels()
  const [labelNotFound, setLabelNotFound] = useState<boolean>(false)
  const [lastSearchTerm, setLastSearchTerm] = useState<string>('')
  const { isProcessing: isLoadingLabel, serverGetRequest } = useServerRequests()
  const { control, handleSubmit, setValue } = useForm<GlobalLabelLookupForm>({
    defaultValues: {
      address: '',
    },
  })
  const { isProcessing: isRemovingEOAs, serverPostRequest: removeEOAsRequest } =
    useServerRequests()
  const {
    isProcessing: isRemovingExternal,
    serverPostRequest: removeExternalRequest,
  } = useServerRequests()

  const onSubmit: SubmitHandler<GlobalLabelLookupForm> = useCallback(
    async ({ address }) => {
      setLabelNotFound(false)
      setLastSearchTerm(address)
      if (!chain) throw new Error('Chain required')

      const result = await serverGetRequest<{
        globalLabels: GlobalLabel[]
      }>({
        path: '/api/admin/lookup/global_label_search',
        params: {
          address,
        },
      })
      if (result && result.data.globalLabels?.length) {
        setGlobalLabels(result.data.globalLabels)
      } else {
        setLabelNotFound(true)
        setGlobalLabels([])
      }
    },
    [chain, serverGetRequest],
  )

  return (
    <OneColumnLayout>
      <div className="space-y-4">
        <ProgressiveBackButton
          hasProgress={!!globalLabels?.length}
          onClick={() => {
            setGlobalLabels([])
            setValue('address', '')
          }}
          homePath="/admin"
        />
        <LookupForm
          title="Public name lookup"
          control={control}
          onSubmit={handleSubmit(onSubmit)}
          inputName="address"
          placeholder={'Enter address'}
          isProcessing={isLoadingLabel}
          hasNoResults={labelNotFound}
        />

        <LookupSection title="Public names">
          <div className="flex space-x-2">
            <Button
              isLoading={isRemovingEOAs}
              onClick={async () => {
                const result = await removeEOAsRequest<{
                  removedLabelsCount: number
                }>({
                  path: '/api/admin/global_labels/remove_eoas',
                  processingMessage: 'Removing EOAs',
                })
                if (result) {
                  if (result.data.removedLabelsCount === 0) {
                    toast.info('No EOAs found')
                  } else {
                    toast.success(
                      `${result.data.removedLabelsCount} global labels removed, reload page to see changes`,
                    )
                  }
                }
              }}
            >
              Remove EOAs
            </Button>
            <Button
              isLoading={isRemovingExternal}
              onClick={async () => {
                const result = await removeExternalRequest<{
                  removedLabelsCount: number
                }>({
                  path: '/api/admin/global_labels/remove_external',
                  processingMessage: 'Removing external labels',
                })
                if (result) {
                  if (result.data.removedLabelsCount === 0) {
                    toast.info('No external labels found')
                  } else {
                    toast.success(
                      `${result.data.removedLabelsCount} global labels removed, reload page to see changes`,
                    )
                  }
                }
              }}
            >
              Remove external labels
            </Button>
          </div>
        </LookupSection>

        {globalLabels?.length ? (
          <div className="">
            <div className="grid grid-cols-5 items-center gap-4 p-2 text-xs font-medium">
              <div>Account</div>
              <div>Label</div>
              <div>Chain</div>
              <div>Submitter</div>
              <div />
            </div>
            {globalLabels.map((globalLabel) => (
              <div
                className="grid grid-cols-5 items-center gap-4 p-2 text-xs transition hover:bg-black/5 dark:hover:bg-white/5"
                key={globalLabel.globalLabelId}
              >
                <AddressLink
                  address={globalLabel.address as IAddress}
                  chainId={globalLabel.chainId as SupportedChainId}
                />
                <HighlightSearchTerm
                  searchString={globalLabel.label}
                  searchTerm={lastSearchTerm}
                />
                <div>
                  <ChainLogo chainId={globalLabel.chainId} withLabel />
                </div>

                <div>
                  {globalLabel.email ? (
                    <Link
                      path={`/admin/users/?user=${encodeURIComponent(
                        globalLabel.email,
                      )}`}
                    >
                      <a className="cursor-pointer hover:underline">
                        <HighlightSearchTerm
                          searchString={globalLabel.email}
                          searchTerm={lastSearchTerm}
                        />
                      </a>
                    </Link>
                  ) : (
                    <Link
                      path={`/admin/teams/orgId?=${encodeURIComponent(
                        globalLabel.orgId,
                      )}`}
                    >
                      <a className="cursor-pointer hover:underline">
                        {globalLabel.orgId}
                      </a>
                    </Link>
                  )}
                </div>
                <div className="flex items-center justify-end">
                  <Button
                    isLoading={isRejectingLabel}
                    onClick={async () => {
                      const result = await rejectLabel(
                        globalLabel.globalLabelId,
                      )
                      if (result) {
                        toast.success('Global label rejected')
                        setValue('address', '')
                        setGlobalLabels(undefined)
                      }
                    }}
                    size="sm"
                  >
                    Remove name
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Tabs
            defaultValue="pending"
            options={[
              { value: 'pending', display: 'Pending' },
              { value: 'approved', display: 'Approved' },
            ]}
          >
            <TabsContent value="pending">
              <PendingGlobalLabels />
            </TabsContent>
            <TabsContent value="approved">
              <ApprovedGlobalLabels />
            </TabsContent>
          </Tabs>
        )}
      </div>
    </OneColumnLayout>
  )
}

const PendingGlobalLabels = () => {
  const { getPendingLabels, isProcessing } = useAdminLabels()
  const [pendingLabels, setPendingLabels] = useState<GlobalLabel[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const filteredLabels = pendingLabels.filter(
    (label) =>
      label.email?.includes(searchTerm) ||
      (label.currentLabel && label.currentLabel.includes(searchTerm)) ||
      (label.label && label.label.includes(searchTerm)),
  )

  const [cursor, setCursor] = useState<string>()

  const loadPendingLabels = useCallback(async () => {
    const { labels, cursor: receivedCursor } = await getPendingLabels(cursor)

    setPendingLabels(
      uniqBy([...pendingLabels, ...labels], (label) => label.globalLabelId),
    )
    setCursor(receivedCursor)
  }, [cursor, getPendingLabels, pendingLabels])

  useEffect(() => {
    loadPendingLabels()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div>
      <input
        type="text"
        placeholder="Filter"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="mb-4 rounded bg-black/5 px-2 py-0.5 text-sm focus:bg-white focus:outline-none focus:ring-1 focus:ring-black/50 dark:bg-white/5 dark:focus:bg-black dark:focus:ring-white/50"
      />
      <div className="divide-y divide-black/10 rounded border border-black/10 dark:divide-white/20 dark:border-white/20">
        <div className="grid grid-cols-5 items-center gap-4 p-2 text-xs font-medium">
          <div>Submitter</div>
          <div>Chain</div>
          <div>Account</div>
          <div>Change</div>
          <div />
        </div>
        {filteredLabels.length === 0 ? (
          <div className="col-span-5 p-3 text-center text-xs">
            No pending global labels - good work
          </div>
        ) : (
          <InfiniteScroll
            dataLength={filteredLabels.length}
            next={() => {
              loadPendingLabels()
            }}
            hasMore={!isProcessing && !!cursor}
            loader={
              <div className={'mx-auto my-4 w-4'}>
                <LoadingSpinner />
              </div>
            }
            className={
              'divide-y divide-gray-100 overflow-visible dark:divide-white/10'
            }
            style={{ overflow: 'visible' }}
          >
            {filteredLabels.map((labelData, index) => (
              <PendingGlobalLabelRow
                key={`pending-global-label-${index}`}
                labelData={labelData}
                onSuccess={() => {
                  setPendingLabels(
                    pendingLabels.filter(
                      (currentLabelData) =>
                        labelData.globalLabelId !==
                        currentLabelData.globalLabelId,
                    ),
                  )
                }}
              />
            ))}
          </InfiniteScroll>
        )}
      </div>
    </div>
  )
}

const PendingGlobalLabelRow = ({
  labelData,
  onSuccess,
}: {
  labelData: GlobalLabel
  onSuccess: () => void
}): JSX.Element => {
  const { isProcessing, approveLabel, rejectLabel } = useAdminLabels()

  return (
    <div
      className="grid grid-cols-5 items-center gap-4 p-2 text-xs transition hover:bg-black/5 dark:hover:bg-white/5"
      data-id={labelData.globalLabelId}
    >
      <div className="truncate">{labelData.email ?? labelData.orgId}</div>
      <div>
        <ChainLogo chainId={labelData.chainId} withLabel />
      </div>
      <div className="flex flex-row gap-2">
        <SplitsAvatar
          address={labelData.address as IAddress}
          chainId={labelData.chainId}
        ></SplitsAvatar>
        <AddressLink
          address={labelData.address as IAddress}
          chainId={labelData.chainId}
          multichain
          shouldShortenAddress
        />
      </div>
      <div className="flex items-center space-x-1">
        <div>
          {labelData.currentLabel ? (
            <span className="text-gray-500 dark:text-gray-400">
              {labelData.currentLabel}
            </span>
          ) : (
            <pre className="rounded-sm bg-black/5 px-1.5 py-px text-[12px] dark:bg-white/20">
              Empty
            </pre>
          )}{' '}
        </div>
        <ArrowRightIcon className="w-3.5 text-gray-300 dark:text-gray-600" />
        <div>{labelData.label} </div>
      </div>
      <div className="flex items-center justify-end space-x-2">
        <Button
          isLoading={isProcessing}
          onClick={async () => {
            const result = await approveLabel(labelData)
            if (result) {
              onSuccess()
            }
          }}
          size="sm"
        >
          Approve
        </Button>
        <Button
          variant="secondary"
          size="sm"
          isLoading={isProcessing}
          onClick={async () => {
            const result = await rejectLabel(labelData.globalLabelId)
            if (result) {
              onSuccess()
            }
          }}
        >
          Reject
        </Button>
      </div>
    </div>
  )
}

const formatTimestamp = (timestamp: string) => {
  return new Date(timestamp).toLocaleDateString('en-us', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

const ApprovedGlobalLabels = () => {
  const { getApprovedLabels } = useAdminLabels()
  const [approvedLabels, setApprovedLabels] = useState<ApprovedGlobalLabel[]>(
    [],
  )
  const [isLoadingLabels, setIsLoadingLabels] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const filteredLabels = approvedLabels.filter(
    (label) =>
      label.email?.includes(searchTerm) ||
      (label.label && label.label.includes(searchTerm)),
  )

  useEffect(() => {
    const loadData = async () => {
      const result = await getApprovedLabels()
      setApprovedLabels(result.labels)
      setIsLoadingLabels(false)
    }

    loadData()
  }, [getApprovedLabels])

  if (isLoadingLabels) return <LoadingIndicator fullScreen={false} />

  return (
    <div>
      <input
        type="text"
        placeholder="Filter"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="mb-4 rounded bg-black/5 px-2 py-0.5 text-sm focus:bg-white focus:outline-none focus:ring-1 focus:ring-black/50 dark:bg-white/5 dark:focus:bg-black dark:focus:ring-white/50"
      />
      <div className="divide-y divide-black/10 rounded border border-black/10 dark:divide-white/20 dark:border-white/20">
        <div className="grid grid-cols-5 items-center gap-4 p-2 text-xs font-medium">
          <div>Label</div>
          <div>Chain</div>
          <div>Submitter</div>
          <div>Account</div>
          <div>Date Approved</div>
        </div>
        {filteredLabels.length === 0 ? (
          <div className="col-span-5 p-3 text-center text-xs">
            No pending global labels - good work
          </div>
        ) : (
          filteredLabels.map((labelData) => (
            <div
              key={labelData.globalLabelId}
              className="grid grid-cols-5 items-center gap-4 p-2 text-xs font-medium"
            >
              <div>{labelData.label} </div>
              <div>
                <ChainLogo chainId={labelData.chainId} withLabel />
              </div>
              <div className="inline hover:underline">
                <Link
                  path={`/admin/users/?user=${encodeURIComponent(
                    labelData.email,
                  )}`}
                >
                  {labelData.email}
                </Link>
              </div>
              <div>
                <AddressLink
                  address={labelData.address as IAddress}
                  chainId={labelData.chainId}
                  shouldShortenAddress
                  shouldUseDisplayName={false}
                />
              </div>
              <div>{formatTimestamp(labelData.updatedAt)}</div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default AdminLabels
