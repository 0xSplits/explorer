'use client'

import React from 'react'

import CodeBlock from '~/app/component-library/CodeBlock'
import ComponentPageLayout from '~/app/component-library/ComponentPageLayout'
import ComponentSection from '~/app/component-library/ComponentSection'
import LoadingSpinner from '~/components/LoadingSpinner'
const ComponentDocumentation = () => {
  return (
    <ComponentPageLayout
      title="LoadingSpinner"
      subtitle="A spinner to indicate loading states."
      propsData={[
        {
          name: 'size',
          type: 'sm | md | lg | xl',
          default: 'md',
          description: '',
        },
        {
          name: 'variant',
          type: 'black | white | default',
          default: 'default',
          description: 'The color of the spinner',
        },
      ]}
    >
      <>
        <ComponentSection>
          <>
            <div className="flex items-center space-x-4">
              <LoadingSpinner size="sm" />
              <LoadingSpinner size="md" />
              <LoadingSpinner size="lg" />
              <LoadingSpinner size="xl" />
            </div>
            <CodeBlock>
              {`<LoadingSpinner size="sm" />
<LoadingSpinner size="md" />
<LoadingSpinner size="lg" />
<LoadingSpinner size="xl" />`}
            </CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <div className="flex items-center space-x-4">
              <LoadingSpinner variant="black" size="sm" />
              <LoadingSpinner variant="black" size="md" />
              <LoadingSpinner variant="black" size="lg" />
              <LoadingSpinner variant="black" size="xl" />
            </div>
            <CodeBlock>
              {`<LoadingSpinner variant="black" size="sm" />
<LoadingSpinner variant="black" size="md" />
<LoadingSpinner variant="black" size="lg" />
<LoadingSpinner variant="black" size="xl" />`}
            </CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <div className="flex items-center space-x-4 rounded bg-black p-6">
              <LoadingSpinner variant="white" size="sm" />
              <LoadingSpinner variant="white" size="md" />
              <LoadingSpinner variant="white" size="lg" />
              <LoadingSpinner variant="white" size="xl" />
            </div>
            <CodeBlock>
              {`<LoadingSpinner variant="white" size="sm" />
<LoadingSpinner variant="white" size="md" />
<LoadingSpinner variant="white" size="lg" />
<LoadingSpinner variant="white" size="xl" />`}
            </CodeBlock>
          </>
        </ComponentSection>
      </>
    </ComponentPageLayout>
  )
}

export default ComponentDocumentation
