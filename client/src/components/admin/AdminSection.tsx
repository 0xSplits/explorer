'use client'

import React, {
  ComponentProps,
  ComponentType,
  Dispatch,
  ReactNode,
  SetStateAction,
  useCallback,
  useEffect,
  useState,
} from 'react'

import { useSearchParams } from 'next/navigation'
import { SubmitHandler, useForm } from 'react-hook-form'
import InfiniteScroll from 'react-infinite-scroll-component'

import Link from '~/components/Link'
import LoadingIndicator from '~/components/LoadingIndicator'
import LoadingSpinner from '~/components/LoadingSpinner'
import { LookupForm } from '~/components/admin/LookupForm'
import SearchResultsTable, {
  SearchResultOption,
} from '~/components/admin/SearchResultsTable'
import OneColumnLayout from '~/components/page-layouts/OneColumnLayout'
import Button from '~/components/ui/button'
import { useAppSelector } from '~/hooks/redux'
import { useAdminIndexItems, useServerRequests } from '~/hooks/useRequests'
import { selectAuthUser } from '~/store/authSlice'
import { cn } from '~/utils/tailwind-utils'

type LookupResult = {
  id: string
  result: string
  createdAt: string
}

type LookupData<ItemDetailShape extends Record<string, unknown>> = {
  searchResults: LookupResult[]
  item: ItemDetailShape
}

type ItemLookupFormShape = {
  term: string
}

type AdminItem = Record<string, unknown> & {
  id: string
}

export type ItemDetailComponent<ItemDetailShape extends AdminItem> =
  ComponentType<{
    item: ItemDetailShape
    setLookupData: Dispatch<
      SetStateAction<LookupData<ItemDetailShape> | undefined>
    >
  }>

export type ItemDetailProps<ItemDetailShape extends AdminItem> = ComponentProps<
  ItemDetailComponent<ItemDetailShape>
>

export type ItemTableRowComponent<ItemIndexShape extends AdminItem> =
  ComponentType<{
    item: ItemIndexShape
    index: number
    selectItem: (term: string) => void
  }>

export type ItemTableRowProps<ItemIndexShape extends AdminItem> =
  ComponentProps<ItemTableRowComponent<ItemIndexShape>>

const AdminSection = <
  ItemDetailShape extends AdminItem,
  ItemIndexShape extends AdminItem,
>({
  ItemDetail,
  ItemTableRow,
  lookupItemPath,
  indexItemsPath,
  routePath,
  indexTableHeaders,
  noItemsText = 'No items',
  lookupFormTitle = 'Search Items',
  lookupFormPlaceholder = 'Enter term',
  tableHeaderClassName = '',
}: {
  ItemDetail: ItemDetailComponent<ItemDetailShape>
  ItemTableRow: ItemTableRowComponent<ItemIndexShape>
  lookupItemPath: string
  indexItemsPath: string
  indexTableHeaders: ReactNode
  routePath: string
  noItemsText?: string
  lookupFormTitle?: string
  lookupFormPlaceholder?: string
  tableHeaderClassName?: string
}) => {
  const authUser = useAppSelector(selectAuthUser)

  const searchParams = useSearchParams()
  const { isProcessing, serverGetRequest } = useServerRequests()

  const [lookupData, setLookupData] = useState<LookupData<ItemDetailShape>>()
  const [searchResults, setSearchResults] = useState<SearchResultOption[]>([])
  const [hasNoResults, setHasNoResults] = useState<boolean>(false)
  const [lastSearchTerm, setLastSearchTerm] = useState<string>('')

  const { control, handleSubmit, setValue } = useForm<ItemLookupFormShape>({
    defaultValues: { term: '' },
  })

  const fetchItemData = useCallback(
    async (term) => {
      setHasNoResults(false)

      const result = await serverGetRequest<LookupData<ItemDetailShape>>({
        path: lookupItemPath,
        params: { term },
      })
      if (result?.data) {
        if (result.data.searchResults) {
          if (result.data.searchResults.length) {
            setSearchResults(
              result.data.searchResults.map(({ result, id, createdAt }) => ({
                result,
                id,
                createdAt,
              })),
            )
          } else {
            setHasNoResults(true)
          }
        } else {
          setLookupData(result?.data)
          window.history.pushState(null, '', `?id=${encodeURIComponent(term)}`)
        }
      } else {
        setLookupData(undefined)
      }
    },
    [serverGetRequest, lookupItemPath],
  )

  useEffect(
    function loadItemDetailsFromIdParam() {
      const id = searchParams?.get('id')
      if (id?.trim()) {
        const decodedId = decodeURIComponent(id.trim())
        setValue('term', decodedId)
        fetchItemData(decodedId)
      }
    },
    [fetchItemData, setValue, searchParams],
  )

  const handleSearchResultSelection = useCallback(
    async (selectedOrg) => {
      setValue('term', '')
      await fetchItemData(selectedOrg.id)
    },
    [fetchItemData, setValue],
  )

  const onSubmit: SubmitHandler<ItemLookupFormShape> = useCallback(
    async ({ term }) => {
      setLookupData(undefined)
      setLastSearchTerm(term)
      await fetchItemData(term)
    },
    [fetchItemData],
  )

  if (!authUser || !authUser.isSplitsAdmin) {
    return (
      <div className="text-center dark:text-white">
        Invalid access to view this page
      </div>
    )
  }

  return (
    <OneColumnLayout>
      <div className="space-y-4">
        <div className="inline text-sm">
          <Link
            path={lookupData ? routePath : '/admin'}
            onClick={() => {
              setLookupData(undefined)
              setSearchResults([])
              setValue('term', '')
            }}
            className="inline-block"
          >
            <Button asChild variant="secondary">
              &larr; Back
            </Button>
          </Link>
        </div>

        <LookupForm
          onSubmit={handleSubmit(onSubmit)}
          isProcessing={isProcessing}
          control={control}
          inputName={'term'}
          placeholder={lookupFormPlaceholder}
          title={lookupFormTitle}
          hasNoResults={hasNoResults}
        />
        {lookupData ? (
          <ItemDetail item={lookupData.item} setLookupData={setLookupData} />
        ) : searchResults.length > 0 ? (
          <SearchResultsTable
            searchTerm={lastSearchTerm}
            searchResults={searchResults}
            onSelect={handleSearchResultSelection}
          />
        ) : (
          <IndexItemsTableContainer<ItemIndexShape>
            indexItemsPath={indexItemsPath}
            headers={indexTableHeaders}
            ItemTableRow={ItemTableRow}
            selectItem={(term) => {
              fetchItemData(term)
              window.history.pushState(
                null,
                '',
                `?id=${encodeURIComponent(term)}`,
              )
            }}
            noItemsText={noItemsText}
            tableHeaderClassName={tableHeaderClassName}
          />
        )}
      </div>
    </OneColumnLayout>
  )
}

const IndexItemsTableContainer = <ItemIndexShape extends AdminItem>({
  indexItemsPath,
  selectItem,
  headers,
  ItemTableRow,
  noItemsText,
  tableHeaderClassName,
}: {
  indexItemsPath: string
  selectItem: (term: string) => void
  headers: ReactNode
  ItemTableRow: ComponentType<{
    item: ItemIndexShape
    index: number
    selectItem: (term: string) => void
  }>
  noItemsText: string
  tableHeaderClassName: string
}) => {
  const [items, setItems] = useState<ItemIndexShape[]>([])
  const [cursor, setCursor] = useState<string>()

  const { getItems, isProcessing } =
    useAdminIndexItems<ItemIndexShape>(indexItemsPath)

  const fetchNextItems = useCallback(async () => {
    const { items: newItems, cursor: newCursor } = await getItems(cursor)
    setItems([...items, ...newItems])
    setCursor(newCursor)
  }, [cursor, items, getItems])

  useEffect(() => {
    fetchNextItems()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (isProcessing && items.length === 0) {
    return <LoadingIndicator fullScreen={false} />
  }

  // NOTE: Looks simple enough right now, but In future, if this table gets more complicated (mainly filters, sorts, search
  // etc.), probably worth using @tanstack/react-table here as well.
  return (
    <div>
      <div className="divide-y divide-black/10 rounded border border-black/10 dark:divide-white/20 dark:border-white/20">
        <div
          className={cn(
            'grid grid-cols-11 items-center gap-2 p-2 text-xs font-medium',
            tableHeaderClassName,
          )}
        >
          {headers}
        </div>
        {items.length === 0 ? (
          <div className="col-span-5 p-3 text-center text-xs">
            {noItemsText}
          </div>
        ) : (
          <InfiniteScroll
            dataLength={items.length}
            next={() => {
              fetchNextItems()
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
            {items.map((item, index) => (
              <ItemTableRow
                key={item.id}
                item={item}
                index={index}
                selectItem={selectItem}
              />
            ))}
          </InfiniteScroll>
        )}
      </div>
    </div>
  )
}

export default AdminSection
