'use client'

import React, { useMemo, useState } from 'react'

import { ColumnDef, createColumnHelper } from '@tanstack/react-table'
import { Pencil, Trash2 } from 'lucide-react'

import AddressBookDialog, {
  AddressBookDialogState,
} from '~/components/AddressBookDialog'
import ChainLogo from '~/components/ChainLogo'
import CopyableAddress from '~/components/CopyableAddress'
import { DataTable } from '~/components/DataTable'
import SplitsAvatar from '~/components/SplitsAvatar'
import Tooltip from '~/components/Tooltip'
import DebouncedInput from '~/components/inputs/DebouncedInput'
import OneColumnLayout from '~/components/page-layouts/OneColumnLayout'
import Button from '~/components/ui/button'
import { Dialog } from '~/components/ui/dialog'
import { useAppSelector } from '~/hooks/redux'
import { AddressBookData, useAddressBookData } from '~/hooks/useAddressBook'
import { selectAuthUser } from '~/store/authSlice'
import { customStringify } from '~/utils'

const AddressBookPage = (): JSX.Element => {
  const authUser = useAppSelector(selectAuthUser)
  const [globalFilter, setGlobalFilter] = useState('')

  const [dialogState, setDialogState] = useState<AddressBookDialogState>()
  const [selectedEntry, setSelectedEntry] = useState<AddressBookData>()

  const columnHelper = createColumnHelper<AddressBookData>()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns: ColumnDef<AddressBookData, any>[] = useMemo(() => {
    return [
      columnHelper.accessor('label', {
        header: 'Name',
        cell: function NameCell(ctx) {
          const row = ctx.row.original
          return (
            <div className="flex items-center space-x-2">
              <SplitsAvatar address={row.address} />
              <div>{ctx.cell.getValue()}</div>
            </div>
          )
        },
      }),
      columnHelper.accessor('address', {
        header: 'Address',
        enableGlobalFilter: false,
        cell: function AddressCell(ctx) {
          return (
            <CopyableAddress
              address={ctx.cell.getValue()}
              shorten={false}
              useENS
            />
          )
        },
      }),
      columnHelper.accessor('chainIds', {
        header: 'Chains',
        cell: function ChainCell(ctx) {
          return (
            <div className="w-64">
              <ChainLogo
                chainIds={ctx.cell.getValue()}
                accountAddress={ctx.row.original.address}
                expandable
                getExpandableLink={(address, chainId) =>
                  `/accounts/${address}/?chainId=${chainId}`
                }
                expandableLinkNewTab={false}
              />
            </div>
          )
        },
      }),
    ]
  }, [columnHelper])

  const data = useAddressBookData()

  if (!authUser) {
    return (
      <div className="text-center dark:text-white">
        Invalid access to view this page
      </div>
    )
  }

  return (
    <OneColumnLayout>
      <div className="space-y-12">
        <div className="flex justify-between">
          <div className="text-xl font-medium lg:text-3xl">Address Book</div>
          <div className="flex space-x-2">
            {/* TODO: import/export CSV */}
            {/* <Button  variant={'icon'}>
              <Upload />
            </Button>
            <Button  variant={'icon'}>
              <Download />
            </Button> */}
            <Button onClick={() => setDialogState('new')}>New entry</Button>
          </div>
        </div>
        <div className="rounded-3xl bg-white p-6 dark:bg-black">
          <div className="grid grid-cols-2 gap-4">
            <DebouncedInput
              value={globalFilter ?? ''}
              onChange={(value) => setGlobalFilter(String(value))}
              placeholder="Search names"
              autoFocus
            />
          </div>
          <DataTable
            columns={columns}
            data={data}
            state={{ globalFilter }}
            emptyMessage={`Your team has no entries${
              globalFilter ? ` matching "${globalFilter}"` : ''
            }`}
            setGlobalFilter={setGlobalFilter}
            rowHover={(row) => {
              return (
                <div className="z-10 flex items-center space-x-2">
                  <Tooltip content="Edit">
                    <Pencil
                      className="h-4 w-4 cursor-pointer text-gray-500 transition hover:text-black dark:hover:text-white"
                      onClick={() => {
                        setSelectedEntry(row.original)
                        setDialogState('edit')
                      }}
                    />
                  </Tooltip>
                  <Tooltip content="Delete">
                    <Trash2
                      className="h-4 w-4 cursor-pointer text-gray-500 transition hover:text-black dark:hover:text-white"
                      onClick={() => {
                        setSelectedEntry(row.original)
                        setDialogState('delete')
                      }}
                    />
                  </Tooltip>
                </div>
              )
            }}
          />
        </div>
        <Dialog
          open={dialogState !== undefined}
          onOpenChange={(open) => {
            if (!open) {
              setDialogState(undefined)
            }
          }}
        >
          <AddressBookDialog
            key={customStringify({ dialogState, selectedEntry })}
            state={dialogState}
            onClose={() => setDialogState(undefined)}
            selectedEntry={selectedEntry}
          />
        </Dialog>
      </div>
    </OneColumnLayout>
  )
}

export default AddressBookPage
