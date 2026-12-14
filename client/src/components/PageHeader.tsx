import React from 'react'

const PageHeader = ({
  title,
  children,
  subtitle,
}: {
  title?: string
  children?: string | JSX.Element
  subtitle?: string | JSX.Element
}) => {
  return (
    <div className="space-y-2">
      <h2 className="text-3xl">{title || children}</h2>
      <p className="text-base text-gray-500">{subtitle}</p>
    </div>
  )
}
export default PageHeader
