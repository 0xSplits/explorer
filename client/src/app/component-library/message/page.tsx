'use client'

import React from 'react'

import CodeBlock from '~/app/component-library/CodeBlock'
import ComponentPageLayout from '~/app/component-library/ComponentPageLayout'
import ComponentSection from '~/app/component-library/ComponentSection'
import Message from '~/components/Message'
import Button from '~/components/ui/button'

const ComponentDocumentation = () => {
  return (
    <ComponentPageLayout
      title="Message"
      subtitle="Messages are used to grab attention and display high-priority information."
      propsData={[
        {
          name: 'variant',
          type: 'info | warning | success',
          default: 'info',
          description: '',
        },
        {
          name: 'icon',
          type: 'JSX.Element',
          default: '',
          description: '',
        },
        {
          name: 'children',
          type: 'JSX.Element | string',
          default: '',
          description: '',
        },
        {
          name: 'text',
          type: 'JSX.Element | string',
          default: '',
          description:
            'Honestly this prop should be deprecated into children...',
        },
        {
          name: 'meta',
          type: 'JSX.Element | string',
          default: '',
          description:
            'Smaller text on the right-hand side of the message. Not currently used',
        },
        {
          name: 'className',
          type: 'string',
          default: '',
          description: '',
        },
        {
          name: 'action',
          type: 'JSX.Element',
          default: '',
          description:
            'A place to add a button on the right-hand side of the message',
        },
      ]}
    >
      <>
        <ComponentSection>
          <>
            <Message>This is a default Message</Message>
            <CodeBlock>{`<Message>This is a default Message</Message>`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <Message variant="info">
              This is an &quot;info&quot; variant Message
            </Message>
            <Message variant="warning">
              This is a &quot;warning&quot; variant Message
            </Message>
            <Message variant="success">
              This is a &quot;success&quot; variant Message
            </Message>
            <CodeBlock defaultOpen={false}>{`<Message variant="info">
  This is an "info" variant Message
</Message>`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <Message variant="warning" meta="2s ago">
              This is a &quot;warning&quot; variant Message
            </Message>
            <CodeBlock defaultOpen={false}>
              {`<Message variant="warning" meta="2s ago">
  This is a "warning" variant Message
</Message>`}
            </CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <Message
              action={
                <Button variant="appAction" onClick={() => {}}>
                  Click
                </Button>
              }
            >
              A message with a Button in the action parameter
            </Message>
            <CodeBlock defaultOpen={false}>
              {`<Message
  action={
    <Button variant="appAction" onClick={() => {}}>
      Click
    </Button>
  }
>
  A message with a Button in the action parameter
</Message>`}
            </CodeBlock>
          </>
        </ComponentSection>
      </>
    </ComponentPageLayout>
  )
}

export default ComponentDocumentation
