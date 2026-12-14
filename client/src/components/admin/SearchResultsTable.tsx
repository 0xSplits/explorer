'use client'

import React from 'react'

import Copyable from '~/components/Copyable'
import { HighlightSearchTerm } from '~/components/admin/utils'
import { displayTimeSince } from '~/utils/display'
export type SearchResultOption = {
  result: string
  id: string
  createdAt?: string
}

export const SearchResultsTable = ({
  searchResults,
  onSelect,
  searchTerm = '',
}: {
  searchResults: SearchResultOption[]
  onSelect: (item: SearchResultOption) => void
  searchTerm?: string
}) => {
  return (
    <div className="divide-y divide-black/10 rounded border border-black/10 dark:divide-white/20 dark:border-white/20">
      <div className="grid grid-cols-10 items-center gap-2 p-2 text-xs font-medium">
        {searchResults.map((searchResult) => {
          const { result, id, createdAt } = searchResult
          const utcTime = new Date(createdAt ?? '').getTime() / 1000
          return (
            <React.Fragment key={id}>
              <div
                className="col-span-5 flex cursor-pointer flex-row items-center gap-2 truncate [&>a]:hover:underline"
                onClick={() => onSelect(searchResult)}
              >
                <HighlightSearchTerm
                  searchString={result}
                  searchTerm={searchTerm}
                ></HighlightSearchTerm>
                <span className="text-gray-400">
                  {displayTimeSince(utcTime)}
                </span>
              </div>
              <div className="col-span-5">
                <Copyable textToCopy={id} variant="code" />
              </div>
            </React.Fragment>
          )
        })}
      </div>
    </div>
  )
}

export default SearchResultsTable
