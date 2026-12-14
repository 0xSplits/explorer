'use client'

import React from 'react'

import { XIcon, ArrowRightIcon } from 'lucide-react'

import CodeBlock from '~/app/component-library/CodeBlock'
import ComponentPageLayout from '~/app/component-library/ComponentPageLayout'
import ComponentSection from '~/app/component-library/ComponentSection'
import Button from '~/components/ui/button'

const ComponentDocumentation = () => {
  return (
    <ComponentPageLayout
      title="Button"
      subtitle="Buttons trigger an action or event, such as submitting a form or displaying a dialog."
      propsData={[
        {
          name: 'size',
          type: 'xs | sm | md | lg',
          default: 'md',
          description: '',
        },
        {
          name: 'variant',
          type: 'default | secondary | tertiary | danger | appAction | newAppAction',
          default: 'default',
          description: '',
        },
        {
          name: 'asChild',
          type: 'boolean',
          default: 'false',
          description:
            'Remove the <button> tag for html reasons while retaining the style',
        },
        {
          name: 'isDisabled',
          type: 'boolean',
          default: 'false',
          description: 'Set button in disabled state',
        },
        {
          name: 'isLoading',
          type: 'boolean',
          default: 'false',
          description: 'Set button in loading state',
        },
        {
          name: 'circle',
          type: 'boolean',
          default: 'false',
          description: 'Make the button visually just a circle',
        },
        {
          name: 'rounded',
          type: 'boolean',
          default: 'false',
          description: 'Make the border-radius full, so like a pill',
        },
        {
          name: 'fullWidth',
          type: 'boolean',
          default: 'false',
          description: 'Make the button full-width',
        },
        {
          name: 'prefix',
          type: 'JSX.Element',
          default: '',
          description: 'An icon to the left of the text',
        },
        {
          name: 'suffix',
          type: 'JSX.Element',
          default: '',
          description: 'An icon to the right of the text',
        },
        {
          name: 'alignLeft',
          type: 'boolean',
          default: 'false',
          description:
            'Button text is by default centered, but this will align the text to the left',
        },
      ]}
    >
      <>
        <ComponentSection title="Sizes">
          <>
            <div className="flex items-start space-x-4">
              <Button size="xs">Extra small</Button>
              <Button size="sm">Small</Button>
              <Button>Default</Button>
              <Button size="lg">Large</Button>
            </div>
            <CodeBlock>
              {`<Button size="xs">Extra small</Button>
<Button size="sm">Small</Button>
<Button>Default</Button>
<Button size="lg">Large</Button>`}
            </CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection title="Variants">
          <>
            <div className="flex items-start space-x-4">
              <Button>Default</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="tertiary">Tertiary</Button>
              <Button variant="danger">Danger</Button>
              <Button variant="appAction">appAction</Button>
            </div>
            <Button variant="newAppAction">newAppAction</Button>
            <CodeBlock>{`<Button>Default</Button>
<Button variant="secondary">Secondary</Button>
<Button variant="tertiary">Tertiary</Button>
<Button variant="danger">Danger</Button>
<Button variant="appAction">appAction</Button>`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection title="Disabled">
          <>
            <div className="flex items-start space-x-4">
              <Button isDisabled disabledReason="This is a disabled button">
                Upload
              </Button>
            </div>
            <CodeBlock>{`<Button isDisabled disabledReason="This is a disabled button">Upload</Button>`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection title="Loading">
          <>
            <Button isLoading>Upload</Button>
            <CodeBlock>{`<Button isLoading>Upload</Button>`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection title="Circle">
          <>
            <div className="flex items-start space-x-4">
              <Button circle size="xs">
                <XIcon />
              </Button>
              <Button circle size="sm">
                <XIcon />
              </Button>
              <Button circle>
                <XIcon />
              </Button>
              <Button circle size="lg">
                <XIcon />
              </Button>
            </div>
            <CodeBlock>
              {`<Button circle size="xs">
  <XIcon />
</Button>
<Button circle size="sm">
  <XIcon />
</Button>
<Button circle>
  <XIcon />
</Button>
<Button circle size="lg">
  <XIcon />
</Button>`}
            </CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection title="Rounded">
          <>
            <div className="flex items-start space-x-4">
              <Button rounded size="xs">
                Upload
              </Button>
              <Button rounded size="sm">
                Upload
              </Button>
              <Button rounded>Upload</Button>
              <Button rounded size="lg">
                Upload
              </Button>
            </div>
            <CodeBlock>
              {`<Button rounded size="xs">
  Upload
</Button>
<Button rounded size="sm">
  Upload
</Button>
<Button rounded>Upload</Button>
<Button rounded size="lg">
  Upload
</Button>`}
            </CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection title="Full width">
          <>
            <div className="flex items-start space-x-4">
              <Button fullWidth>Upload</Button>
            </div>
            <CodeBlock>{`<Button fullWidth>Upload</Button>`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection title="Prefix and suffix">
          <>
            <div className="flex items-start space-x-4">
              <Button size={'xs'} prefix={<XIcon />}>
                Close
              </Button>
              <Button size={'sm'} prefix={<XIcon />}>
                Close
              </Button>
              <Button prefix={<XIcon />}>Close</Button>
              <Button variant={'secondary'} suffix={<ArrowRightIcon />}>
                Next
              </Button>
            </div>
            <CodeBlock>
              {`<Button size={'xs'} prefix={<XIcon />}>
  Close
</Button>
<Button size={'sm'} prefix={<XIcon />}>
  Close
</Button>
<Button prefix={<XIcon />}>Close</Button>
<Button variant={'secondary'} suffix={<ArrowRightIcon />}>
  Next
</Button>`}
            </CodeBlock>
          </>
        </ComponentSection>
      </>
    </ComponentPageLayout>
  )
}

export default ComponentDocumentation
