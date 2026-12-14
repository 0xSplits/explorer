'use client'

import React from 'react'

import CodeBlock from '~/app/component-library/CodeBlock'
import ComponentPageLayout from '~/app/component-library/ComponentPageLayout'
import ComponentSection from '~/app/component-library/ComponentSection'
import Pill from '~/components/Pill'
import StatusPill from '~/components/StatusPill'
const ComponentDocumentation = () => {
  return (
    <ComponentPageLayout
      title="Pill"
      subtitle="A label that emphasizes an element that requires attention, or helps categorize with other similar elements."
      propsData={[
        {
          name: 'children',
          type: 'JSX.Element | string',
          default: '',
          description: 'The content',
          required: true,
        },
        {
          name: 'size',
          type: 'sm | md | lg',
          default: 'md',
          description: '',
        },
        {
          name: 'variant',
          type: 'default | sponsor',
          default: 'default',
          description: 'Add special styling for specific pills',
        },
        {
          name: 'color',
          type: 'string',
          default: '',
          description:
            'A hexadecimal color (without the hashtag) that determines the text and the background',
        },
        {
          name: 'hasBorder',
          type: 'boolean',
          default: 'false',
          description: 'Adds a 1px border of the set color',
        },
      ]}
    >
      <>
        <ComponentSection title="Pill">
          <>
            <div className="flex items-center space-x-4">
              <Pill>Example</Pill>
              <Pill variant="sponsor">Sponsor 10%</Pill>
              <Pill size="sm" color="9819c0" hasBorder>
                Example Tag
              </Pill>
            </div>
            <CodeBlock defaultOpen>{`<Pill>Example</Pill>
<Pill variant="sponsor">Sponsor 10%</Pill>
<Pill size="sm" color="9819c0" hasBorder>Example</Pill>
`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection title="StatusPill">
          <>
            <div className="flex items-center space-x-4">
              <StatusPill text="Default" />
              <StatusPill variant="active" />
              <StatusPill variant="complete" />
              <StatusPill variant="complete" text="Success!" />
            </div>
            <CodeBlock>
              {`<StatusPill text="Pending" />
<StatusPill variant="active" />
<StatusPill variant="complete" />
<StatusPill variant="complete" text="Success!" />`}
            </CodeBlock>
          </>
        </ComponentSection>
      </>
    </ComponentPageLayout>
  )
}

export default ComponentDocumentation
