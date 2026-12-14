import React from 'react'

import { ColumnDef, createColumnHelper } from '@tanstack/react-table'

import Card from '~/components/Card'
import { DataTable } from '~/components/DataTable'
import PageHeader from '~/components/PageHeader'
type ComponentPropLineItem = {
  name: string
  type: string
  default?: string
  description: string
  required?: boolean
}
const ComponentPageProps = ({ data }: { data: ComponentPropLineItem[] }) => {
  const columnHelper = createColumnHelper<ComponentPropLineItem>()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns: ColumnDef<ComponentPropLineItem, any>[] = [
    columnHelper.accessor((row) => row.name, {
      id: 'name',
      cell: (info) => {
        return (
          <span className="text-xs">
            {info.getValue()}
            {info.row.original.required && (
              <span className="text-red-500">*</span>
            )}
          </span>
        )
      },
      header: () => <span>Props</span>,
      footer: (info) => info.column.id,
    }),
    columnHelper.accessor((row) => row.type, {
      id: 'type',
      cell: (info) => (
        <code className="text-xs text-primary-500">{info.getValue()}</code>
      ),
      header: () => <span>Type</span>,
    }),
    columnHelper.accessor((row) => row.default, {
      id: 'default',
      cell: (info) => <code className="text-xs">{info.getValue()}</code>,
      header: () => <span>Default</span>,
      footer: (info) => info.column.id,
    }),
    columnHelper.accessor((row) => row.description, {
      id: 'description',
      cell: (info) => <span className="text-xs">{info.getValue()}</span>,
      header: () => <span>Description</span>,
      footer: (info) => info.column.id,
    }),
  ]
  return (
    <Card>
      <div>
        <DataTable hasPagination={false} data={data} columns={columns} />
      </div>
    </Card>
  )
}
const ComponentPageLayout = ({
  title,
  subtitle,
  children,
  propsData = [],
}: {
  title: string
  subtitle?: string
  children: JSX.Element
  propsData?: ComponentPropLineItem[]
}) => {
  return (
    <div className="mb-12 max-w-prose space-y-12">
      <PageHeader title={title} subtitle={subtitle} />
      {!!propsData.length && <ComponentPageProps data={propsData} />}
      {children}
    </div>
  )
}
export default ComponentPageLayout
