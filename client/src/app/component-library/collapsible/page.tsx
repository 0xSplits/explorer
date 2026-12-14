'use client'

import React from 'react'

import { FolderClosed, FolderOpen } from 'lucide-react'

import CodeBlock from '~/app/component-library/CodeBlock'
import ComponentPageLayout from '~/app/component-library/ComponentPageLayout'
import ComponentSection from '~/app/component-library/ComponentSection'
import EmptyState from '~/components/EmptyState'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '~/components/ui/collapsible'

const ComponentDocumentation = () => {
  return (
    <ComponentPageLayout
      title="Collapsible"
      subtitle="Reveal a section below on click."
      propsData={[
        {
          name: 'children',
          type: 'JSX.Element',
          default: '',
          description: 'What is hidden by the collapsible',
        },
        {
          name: 'defaultOpen',
          type: 'boolean',
          default: 'false',
          description: 'Whether the collapsible should be open by default',
        },
        {
          name: 'className',
          type: 'string',
          default: '',
          description:
            'Added to `CollapsibleTrigger` to overwrite classes and apply custom styles',
        },
      ]}
    >
      <>
        <ComponentSection title="Basic">
          <>
            <Collapsible>
              <CollapsibleTrigger>View More</CollapsibleTrigger>
              <CollapsibleContent>
                <EmptyState title="Closed by default" icon={<FolderClosed />}>
                  <p>This section is closed by default.</p>
                </EmptyState>
              </CollapsibleContent>
            </Collapsible>
            <CodeBlock>
              {`<Collapsible>
  <CollapsibleTrigger>View More</CollapsibleTrigger>
  <CollapsibleContent>
    <EmptyState title="Closed by default" icon={<FolderClosed />}>
      <p>This section is closed by default.</p>
    </EmptyState>
  </CollapsibleContent>
</Collapsible>`}
            </CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection title="Default open">
          <>
            <Collapsible defaultOpen>
              <CollapsibleTrigger>View More</CollapsibleTrigger>
              <CollapsibleContent>
                <EmptyState title="Open by default" icon={<FolderOpen />}>
                  <p>This section is open by default.</p>
                </EmptyState>
              </CollapsibleContent>
            </Collapsible>
            <CodeBlock>
              {`<Collapsible defaultOpen>
  <CollapsibleTrigger>View More</CollapsibleTrigger>
  <CollapsibleContent>
    <EmptyState title="Closed by default" icon={<FolderClosed />}>
      <p>This section is closed by default.</p>
    </EmptyState>
  </CollapsibleContent>
</Collapsible>`}
            </CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection title="Custom classes">
          <>
            <Collapsible>
              <CollapsibleTrigger className="text-base font-medium">
                View More
              </CollapsibleTrigger>
              <CollapsibleContent>
                <EmptyState title="Closed by default" icon={<FolderOpen />}>
                  <p>Lorem ipsum</p>
                </EmptyState>
              </CollapsibleContent>
            </Collapsible>
            <CodeBlock>
              {`<Collapsible>
<CollapsibleTrigger className="font-medium text-base">
  View More
</CollapsibleTrigger>
<CollapsibleContent>
  <EmptyState title="Closed by default" icon={<FolderOpen />}>
    <p>Lorem ipsum</p>
  </EmptyState>
</CollapsibleContent>
</Collapsible>`}
            </CodeBlock>
          </>
        </ComponentSection>
      </>
    </ComponentPageLayout>
  )
}

export default ComponentDocumentation
