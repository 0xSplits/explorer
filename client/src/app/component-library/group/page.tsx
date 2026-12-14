'use client'

import React from 'react'

import { Book, HeartHandshake, MessageCircleQuestion } from 'lucide-react'

import CodeBlock from '~/app/component-library/CodeBlock'
import ComponentPageLayout from '~/app/component-library/ComponentPageLayout'
import ComponentSection from '~/app/component-library/ComponentSection'
import Group from '~/components/Group'
import List from '~/components/List'
import Token from '~/components/Token'

const ComponentDocumentation = () => {
  return (
    <ComponentPageLayout
      title="Group"
      subtitle="Groups are used to display interactive lists. They comprise ListItems."
      propsData={[
        {
          name: 'label',
          type: 'string',
          default: '',
          description: 'Title of the grouping',
        },
        {
          name: 'secondaryDisplay',
          type: 'JSX.Element',
          default: '',
          description: 'Displays action(s) in the top right',
        },
        {
          name: 'children',
          type: 'JSX.Element[] | JSX.Element',
          default: '',
          description: 'Accepts a <List> component',
        },
      ]}
    >
      <>
        <ComponentSection title="Basic with action and footer">
          <>
            <Group
              label="Available actions"
              secondaryDisplay={
                <div className="cursor-pointer text-xs font-medium text-primary-500 hover:text-primary-600 dark:hover:text-primary-400">
                  Upload
                </div>
              }
            >
              <List
                items={[
                  {
                    content: 'Ask a question',
                    image: <MessageCircleQuestion className="w-5" />,
                  },
                  {
                    content: 'Make a donation',
                    image: <HeartHandshake className="w-5" />,
                  },
                  {
                    content: 'Read the docs',
                    image: <Book className="w-5" />,
                  },
                ]}
                footer="These actions are brought to you by Splits"
              />
            </Group>
            <CodeBlock>{`<Group
  label="Available actions"
  secondaryDisplay={
    <div className="text-xs text-primary-500 hover:text-primary-600 dark:hover:text-primary-400 cursor-pointer font-medium">
      Upload
    </div>
  }
>
  <List
    items={[
      {
        content: 'Ask a question',
        image: <MessageCircleQuestion className="w-5" />,
      },
      {
        content: 'Make a donation',
        image: <HeartHandshake className="w-5" />,
      },
      {
        content: 'Read the docs',
        image: <Book className="w-5" />,
      },
    ]}
    footer="These actions are brought to you by Splits"
  />
</Group>`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection title="Empty group">
          <>
            <Group label="Available actions">
              <List items={[]} />
            </Group>
            <CodeBlock>{`<Group label="Available actions">
  <List items={[]} />
</Group>`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection title="With advanced items">
          <>
            <Group label="Select token to sell">
              <List
                items={[
                  {
                    content: '501.02 USDC',
                    image: (
                      <Token
                        chainId={8453}
                        address="0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"
                        hasIcon
                      />
                    ),
                    meta: '$501.02',
                    subtitle: '1,5031.3342 available available',
                    isSelected: true,
                  },
                  {
                    content: '0.1535 WETH',
                    image: (
                      <Token
                        chainId={8453}
                        address="0x0578d8a44db98b23bf096a382e016e29a5ce0ffe"
                      />
                    ),
                    meta: '$501.09',
                    subtitle: '0.1858 available',
                    isSelected: false,
                  },
                  {
                    content: '0.1538 ETH',
                    image: (
                      <Token
                        chainId={8453}
                        address="0xb56d0839998fd79efcd15c27cf966250aa58d6d3"
                      />
                    ),
                    meta: '$501.58',
                    subtitle: '0.2763 available',
                    isSelected: false,
                  },
                ]}
                footer="Selected token will be swapped for OP"
              />
            </Group>
            <CodeBlock>{`TODO`}</CodeBlock>
          </>
        </ComponentSection>
      </>
    </ComponentPageLayout>
  )
}

export default ComponentDocumentation
