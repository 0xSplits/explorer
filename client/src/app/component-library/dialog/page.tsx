'use client'

import React from 'react'

import CodeBlock from '~/app/component-library/CodeBlock'
import ComponentPageLayout from '~/app/component-library/ComponentPageLayout'
import ComponentSection from '~/app/component-library/ComponentSection'
import Button from '~/components/ui/button'
import {
  Dialog,
  DialogTrigger,
  SplitsDialogContent,
} from '~/components/ui/dialog'

const ComponentDocumentation = () => {
  return (
    <ComponentPageLayout
      title="Dialog"
      subtitle="Create modals that automatically convert to drawers on mobile."
    >
      <>
        <ComponentSection>
          <>
            <Dialog>
              <DialogTrigger>Click me</DialogTrigger>
              <SplitsDialogContent id="dialog-1" title="Simplest Dialog">
                <div>Clicked</div>
              </SplitsDialogContent>
            </Dialog>

            <CodeBlock>
              {`<Dialog>
  <DialogTrigger>Click me</DialogTrigger>
  <SplitsDialogContent title="Simplest Dialog">
    <div>Clicked</div>
  </SplitsDialogContent>
</Dialog>`}
            </CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <Dialog>
              <DialogTrigger>
                <Button>Click me for a confirmation dialog</Button>
              </DialogTrigger>
              <SplitsDialogContent
                id="dialog-2"
                title="Dialog Two"
                appButton={{ text: 'Confirm' }}
              >
                <div>Clicked</div>
              </SplitsDialogContent>
            </Dialog>

            <CodeBlock defaultOpen={false}>
              {`<Dialog>
  <DialogTrigger>
    <Button>Click me for a confirmation dialog</Button>
  </DialogTrigger>
  <SplitsDialogContent
    id="dialog-2"
    title="Dialog Two"
    appButton={{ text: 'Confirm' }}
  >
    <div>Clicked</div>
  </SplitsDialogContent>
</Dialog>`}
            </CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <Dialog>
              <DialogTrigger>
                <Button>Click me for a deletion dialog</Button>
              </DialogTrigger>
              <SplitsDialogContent
                id="dialog-3"
                title="Are you sure?"
                deleteButton={{ text: 'Delete' }}
              >
                <div>This will delete everything.</div>
              </SplitsDialogContent>
            </Dialog>
            <CodeBlock defaultOpen={false}>
              {`<Dialog>
  <DialogTrigger>
    <Button>Click me for a deletion dialog</Button>
  </DialogTrigger>
  <SplitsDialogContent
    id="dialog-3"
    title="Are you sure?"
    deleteButton={{ text: 'Delete' }}
  >
    <div>This will delete everything.</div>
  </SplitsDialogContent>
</Dialog>`}
            </CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <Dialog>
              <DialogTrigger>
                <Button>Click for transaction Dialog</Button>
              </DialogTrigger>
              <SplitsDialogContent
                id="dialog-3"
                title="Execute Transaction"
                transactionButton={{
                  chainId: 1,
                  gasEstimate: 21000n,
                  text: 'Submit',
                }}
              >
                <div>Deploy this Split?</div>
              </SplitsDialogContent>
            </Dialog>
            <CodeBlock defaultOpen={false}>
              {`<Dialog>
  <DialogTrigger>
    <Button>Click for transaction Dialog</Button>
  </DialogTrigger>
  <SplitsDialogContent
    id="dialog-3"
    title="Execute Transaction"
    transactionButton={{
      chainId: 1,
      gasEstimate: 21000n,
      text: 'Submit',
    }}
  >
    <div>Deploy this Split?</div>
  </SplitsDialogContent>
</Dialog>`}
            </CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <Dialog>
              <DialogTrigger>
                <Button>Click for Cancel/Delete Dialog</Button>
              </DialogTrigger>
              <SplitsDialogContent
                id="dialog-3"
                title="Execute Transaction"
                cancelButton={{ text: 'Cancel' }}
                deleteButton={{ text: 'Delete' }}
              >
                <div>Deploy this Split?</div>
              </SplitsDialogContent>
            </Dialog>
            <CodeBlock defaultOpen={false}>
              {`<Dialog>
  <DialogTrigger>
    <Button>Click for transaction Dialog</Button>
  </DialogTrigger>
  <SplitsDialogContent
    id="dialog-3"
    title="Execute Transaction"
    transactionButton={{
      chainId: 1,
      gasEstimate: 21000n,
      text: 'Submit',
    }}
  >
    <div>Deploy this Split?</div>
  </SplitsDialogContent>
</Dialog>`}
            </CodeBlock>
          </>
        </ComponentSection>
      </>
    </ComponentPageLayout>
  )
}

export default ComponentDocumentation
