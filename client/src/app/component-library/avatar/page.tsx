'use client'

import React from 'react'

import CodeBlock from '~/app/component-library/CodeBlock'
import ComponentPageLayout from '~/app/component-library/ComponentPageLayout'
import ComponentSection from '~/app/component-library/ComponentSection'
import Avatar from '~/components/Avatar'

const ComponentDocumentation = () => {
  return (
    <ComponentPageLayout
      title="Avatar"
      subtitle="Avatars represent an account or contract. Stacked avatars represent a group of accounts or contracts."
      propsData={[
        {
          name: 'size',
          type: 'number',
          default: '16',
          description: 'The size of the Avatar',
        },

        {
          name: 'image',
          type: 'string',
          default: '',
          description:
            'An (ens) image URL to show as the avatar instead of blockies',
        },
        {
          name: 'address',
          type: 'IAddress',
          default: '0x000...000',
          description:
            'An address used to generate the Blockie if the accountType is `user`',
        },
        {
          name: 'accountType',
          type: 'IAccountType',
          default: 'user',
          description:
            'If the account type is not user, show the symbol for one of the Splits contract types.',
        },
        {
          name: 'parentEntityType',
          type: 'string',
          default: '',
          description:
            'Necessary to determine some intricacy between diversifier and swapper',
        },
      ]}
    >
      <>
        <ComponentSection>
          <>
            <Avatar />
            <CodeBlock>{`<Avatar/>`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <Avatar accountType="split" />
            <CodeBlock>{`<Avatar accountType="split"/>`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <Avatar image="https://placekitten.com/300/300" size={24} />
            <CodeBlock>
              {`<Avatar image="https://placekitten.com/300/300" size={24} />`}
            </CodeBlock>
          </>
        </ComponentSection>
      </>
    </ComponentPageLayout>
  )
}

export default ComponentDocumentation
