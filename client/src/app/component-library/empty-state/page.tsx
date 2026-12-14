'use client'

import React from 'react'

import { HelpCircleIcon } from 'lucide-react'

import CodeBlock from '~/app/component-library/CodeBlock'
import ComponentPageLayout from '~/app/component-library/ComponentPageLayout'
import ComponentSection from '~/app/component-library/ComponentSection'
import EmptyState from '~/components/EmptyState'
const ComponentDocumentation = () => {
  return (
    <ComponentPageLayout
      title="EmptyState"
      subtitle="A component to show when there is no content."
      propsData={[
        {
          name: 'icon',
          type: 'JSX.Element',
          default: '',
          description: 'Icon to display',
        },
        {
          name: 'title',
          type: 'JSX.Element | string',
          default: '',
          description: 'Title',
        },
        {
          name: 'children',
          type: 'JSX.Element | string',
          default: '',
          description: 'The content',
        },
        {
          name: 'textSize',
          type: 'xs | inherit',
          default: '',
          description: 'The text size of the content',
        },
        {
          name: 'fullScreen',
          type: 'boolean',
          default: 'false',
          description:
            'Whether this component should fill the size of the screen',
        },
      ]}
    >
      <>
        <ComponentSection>
          <>
            <EmptyState>Nothing is here.</EmptyState>
            <CodeBlock>{`<EmptyState>Nothing is here.</EmptyState>`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <EmptyState icon={<HelpCircleIcon />} title="Empty State">
              This should be one sentence only. Maybe two max.
            </EmptyState>
            <CodeBlock>
              {`<EmptyState icon={<HelpCircleIcon />} title="Empty State">
  This should be one sentence only. Maybe two max.
</EmptyState>`}
            </CodeBlock>
          </>
        </ComponentSection>
      </>
    </ComponentPageLayout>
  )
}
export default ComponentDocumentation
