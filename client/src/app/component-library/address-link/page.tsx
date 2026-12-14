'use client'

import React from 'react'

import CodeBlock from '~/app/component-library/CodeBlock'
import ComponentPageLayout from '~/app/component-library/ComponentPageLayout'
import ComponentSection from '~/app/component-library/ComponentSection'
import AddressLink from '~/components/AddressLink'
import Avatar from '~/components/Avatar'
const ComponentDocumentation = () => {
  return (
    <ComponentPageLayout
      title="AddressLink"
      subtitle="Add the hover card to an address, and automatically resolve the ENS or global name."
      propsData={[
        {
          name: 'address',
          type: 'IAddress',
          description: 'The address',
          required: true,
        },
        {
          name: 'chainId',
          type: 'SupportedChainId',
          default: '',
          description:
            'The chain to resolve balances on the hover card, as well as sets the chain to link to',
          required: true,
        },

        {
          name: 'shouldUseDisplayName',
          type: 'boolean',
          default: 'true',
          description: 'Enables ENS/global name resolution',
        },

        {
          name: 'multichain',
          type: 'boolean',
          default: '',
          description: 'Allows cross-chain display names',
        },
        {
          name: 'shouldShortenAddress',
          type: 'boolean',
          default: '',
          description: 'Enables the shorthand of the address hash.',
        },
        {
          name: 'align',
          type: 'start | center | end',
          default: 'center',
          description: 'Sets positioning of the hovercard',
        },
      ]}
    >
      <>
        <ComponentSection>
          <>
            <AddressLink
              address="0xaD30f7EEBD9Bd5150a256F47DA41d4403033CdF0"
              chainId={1}
            />
            <CodeBlock>{`<AddressLink
  address="0xaD30f7EEBD9Bd5150a256F47DA41d4403033CdF0"
  chainId={1}
/>`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <div>Avatar + AddressLink</div>
            <div className="flex flex-row items-center gap-2">
              <Avatar address="0xaD30f7EEBD9Bd5150a256F47DA41d4403033CdF0" />
              <AddressLink
                address="0xaD30f7EEBD9Bd5150a256F47DA41d4403033CdF0"
                chainId={1}
              />
            </div>
            <CodeBlock>{`<Avatar address="0xaD30f7EEBD9Bd5150a256F47DA41d4403033CdF0" />
<AddressLink
  address="0xaD30f7EEBD9Bd5150a256F47DA41d4403033CdF0"
  chainId={1}
/>`}</CodeBlock>
          </>
        </ComponentSection>
      </>
    </ComponentPageLayout>
  )
}

export default ComponentDocumentation
