'use client'

import React from 'react'

import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from '~/components/ui/collapsible'

const CodeBlock = ({
  defaultOpen = false,
  children,
}: {
  defaultOpen?: boolean
  children: string
}) => {
  return (
    <div>
      <Collapsible defaultOpen={defaultOpen}>
        <CollapsibleTrigger>Code</CollapsibleTrigger>
        <CollapsibleContent>
          <div className="overflow-x-hidden text-ellipsis rounded bg-gray-100 p-3 dark:bg-gray-900">
            <code className="whitespace-pre text-xs">{children}</code>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  )
}
export default CodeBlock
