'use client'

import React from 'react'

import CodeBlock from '~/app/component-library/CodeBlock'
import ComponentPageLayout from '~/app/component-library/ComponentPageLayout'
import ComponentSection from '~/app/component-library/ComponentSection'
import Skeleton, { ActivityItemSkeleton } from '~/components/Skeleton'

const ComponentDocumentation = () => {
  return (
    <ComponentPageLayout
      title="Skeleton"
      subtitle="Generic loading states for items."
      propsData={[
        {
          name: 'length',
          type: 'number',
          default: '',
          description: 'The length of the non-circle skeleton in rem',
        },
        {
          name: 'size',
          type: `sm | md | lg`,
          default: 'md',
          description:
            'The height of the rectangle, or the diameter of the circle',
        },
        {
          name: 'circle',
          type: `boolean`,
          default: 'false',
          description: 'Turns the skeleton into a circle',
        },
        {
          name: 'customCircleSize',
          type: `number`,
          default: '',
          description: 'A pixel value of the length of the circle.',
        },
      ]}
    >
      <>
        <ComponentSection>
          <>
            <h2>Default</h2>
            <Skeleton />
            <CodeBlock>{`<Skeleton />`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <h2>Sizes</h2>
            <Skeleton size="sm" />
            <Skeleton size="md" />
            <Skeleton size="lg" />
            <CodeBlock>{`<Skeleton size="sm" />
<Skeleton size="md" />
<Skeleton size="lg" />`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <h2>With length prop</h2>
            <Skeleton length={4} />

            <CodeBlock>{`<Skeleton length={4} />`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <h2>Circle</h2>
            <Skeleton circle />
            <CodeBlock>{`<Skeleton circle />`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <h2>Circle Sizes</h2>
            <div className="flex items-center space-x-4">
              <Skeleton circle size="sm" />
              <Skeleton circle size="md" />
              <Skeleton circle size="lg" />
            </div>
            <CodeBlock>{`<Skeleton circle size="sm" />
<Skeleton circle size="md" />
<Skeleton circle size="lg" />`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <h2>ActivityItemSkeleton</h2>

            <ActivityItemSkeleton />
            <CodeBlock>{`<ActivityItemSkeleton />`}</CodeBlock>
          </>
        </ComponentSection>
      </>
    </ComponentPageLayout>
  )
}

export default ComponentDocumentation
