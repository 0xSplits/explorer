'use client'

import React from 'react'

import CodeBlock from '~/app/component-library/CodeBlock'
import ComponentPageLayout from '~/app/component-library/ComponentPageLayout'
import ComponentSection from '~/app/component-library/ComponentSection'
import Copyable from '~/components/Copyable'

const ComponentDocumentation = () => {
  return (
    <ComponentPageLayout
      title="Copyable"
      subtitle="Text that can be clicked to copy"
      propsData={[
        {
          name: 'textToCopy',
          type: 'string',
          default: '',
          description: 'The text to be copied to clipboard',
          required: true,
        },
        {
          name: 'variant',
          type: 'default | code',
          default: 'default',
          description: '',
        },
        {
          name: 'children',
          type: 'JSX.Element | string',
          default: '',
          description:
            'Optionally show something instead of the textToCopy, for example a shortened address',
        },
        {
          name: 'copySuccessMessage',
          type: 'string',
          default: 'Copied to clipboard',
          description: 'The text to show in the toast upon copying',
        },
        {
          name: 'className',
          type: 'string',
          default: '',
          description: '',
        },
      ]}
    >
      <>
        <ComponentSection>
          <>
            <Copyable textToCopy="Lorem Ipsum" />
            <CodeBlock>{`<Copyable textToCopy="Lorem Ipsum" />`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <Copyable textToCopy="secret_passw0rd" variant="code" />

            <CodeBlock>
              {`<Copyable textToCopy="secret_passw0rd" variant="code" />`}
            </CodeBlock>
          </>
        </ComponentSection>
      </>
    </ComponentPageLayout>
  )
}
export default ComponentDocumentation
