import React from 'react'

import {
  ColumnDef,
  Row,
  Table as TableType,
  TableState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { AnnoyedIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'

import EmptyState from '~/components/EmptyState'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '~/components/ui/table'

const PAGE_SIZE = 10

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  rowHover?: (row: Row<TData>) => JSX.Element
  setGlobalFilter?: (value: string) => void
  state?: Partial<TableState>
  emptyMessage?: string
  hasPagination?: boolean
}

export function DataTable<TData, TValue>({
  columns,
  data,
  rowHover,
  setGlobalFilter,
  state,
  emptyMessage,
  hasPagination = true,
}: DataTableProps<TData, TValue>) {
  const table = useReactTable({
    initialState: hasPagination
      ? {
          pagination: {
            pageSize: PAGE_SIZE,
            pageIndex: 0,
          },
        }
      : {},
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    onGlobalFilterChange: setGlobalFilter,
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    state,
    enableHiding: true,
    autoResetPageIndex: false,
  })

  return (
    <div className="flex flex-col space-y-4">
      {hasPagination && (
        <div className="flex justify-end">
          <Pagination table={table} pageSize={PAGE_SIZE} />
        </div>
      )}
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className="hover:bg-transparent">
              {headerGroup.headers.map((header) => {
                return (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </TableHead>
                )
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows?.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={row.getIsSelected() && 'selected'}
                secondaryDisplay={rowHover && rowHover(row)}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center">
                <EmptyState icon={<AnnoyedIcon />} title="No entries found">
                  {emptyMessage}
                </EmptyState>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}

interface IPaginationProps<T> {
  table: TableType<T>
  pageSize: number
}

export const Pagination = <T,>({
  table,
  pageSize,
}: IPaginationProps<T>): JSX.Element => {
  const numRows = table.getFilteredRowModel().rows.length
  const pageIndex = table.getState().pagination.pageIndex

  const pageCountStart = numRows === 0 ? 0 : pageIndex * pageSize + 1
  const pageCountEnd = Math.min((pageIndex + 1) * pageSize, numRows)
  const pageCountTotal = numRows
  return (
    <div className="flex items-center justify-end space-x-1 text-xs">
      <button
        className="px-1 disabled:cursor-not-allowed disabled:opacity-30"
        onClick={() => table.previousPage()}
        disabled={!table.getCanPreviousPage()}
      >
        <ChevronLeftIcon className="w-4" />
      </button>
      <div className="flex">
        {pageCountStart}-{pageCountEnd} of {pageCountTotal}
      </div>
      <button
        className="px-1 disabled:cursor-not-allowed disabled:opacity-30"
        onClick={() => table.nextPage()}
        disabled={!table.getCanNextPage()}
      >
        <ChevronRightIcon className="w-4" />
      </button>
    </div>
  )
}
