import React from 'react'

import Card from '~/components/Card'
const ComponentSection = ({
  title,
  children,
}: {
  title?: string
  children: JSX.Element
}) => {
  return (
    <Card>
      <>
        {title && (
          <h3 className="text-xl font-medium text-black dark:text-white">
            {title}
          </h3>
        )}
        {children}
      </>
    </Card>
  )
}
export default ComponentSection
