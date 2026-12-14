'use client'

import React from 'react'

import CodeBlock from '~/app/component-library/CodeBlock'
import ComponentPageLayout from '~/app/component-library/ComponentPageLayout'
import ComponentSection from '~/app/component-library/ComponentSection'
import { Tabs, TabsContent } from '~/components/ui/tabs'

const ComponentDocumentation = () => {
  return (
    <ComponentPageLayout
      title="Tabs"
      subtitle="Switch between multiple pages in the same place."
    >
      <>
        <ComponentSection>
          <>
            <Tabs
              defaultValue="option-1"
              options={[
                {
                  value: 'option-1',
                  display: 'Option 1',
                },
                {
                  value: 'option-2',
                  display: 'Option 2',
                },
              ]}
            >
              <TabsContent value="option-1">Lorem ipsum...</TabsContent>
              <TabsContent value="option-2">Pellentesque diam...</TabsContent>
            </Tabs>
            <CodeBlock>
              {`<Tabs
  defaultValue="option-1"
  options={[
    {
      value: 'option-1',
      display: 'Option 1',
    },
    {
      value: 'option-2',
      display: 'Option 2',
    },
  ]}
  >
  <TabsContent value="option-1">Lorem ipsum...</TabsContent>
  <TabsContent value="option-2">Pellentesque diam...</TabsContent>
</Tabs>`}
            </CodeBlock>
          </>
        </ComponentSection>
      </>
    </ComponentPageLayout>
  )
}

export default ComponentDocumentation
