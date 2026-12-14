'use client'

import React from 'react'

import CodeBlock from '~/app/component-library/CodeBlock'
import ComponentPageLayout from '~/app/component-library/ComponentPageLayout'
import ComponentSection from '~/app/component-library/ComponentSection'
import CopyableAddress from '~/components/CopyableAddress'

const ComponentDocumentation = () => {
  return (
    <ComponentPageLayout
      title="CopyableAddress"
      subtitle="A Copyable that automatically shortens the address, can accounts
        for ENS, and can append the explorer external link"
      propsData={[
        {
          name: 'address',
          type: 'string',
          default: '',
          description: 'The Address to be copied to clipboard',
          required: true,
        },
        {
          name: 'chainId',
          type: 'SupportChainId',
          default: '',
          description: 'A chain to lookup the ens, defaults to mainnet',
        },
        {
          name: 'shorten',
          type: 'boolean',
          default: 'true',
          description: 'Shorten the address',
        },
        {
          name: 'useENS',
          type: 'boolean',
          default: 'false',
          description:
            'Whether to automatically switch out the address for the ENS if found',
        },
        {
          name: 'copySuccessMessage',
          type: 'string',
          default: 'Copied to clipboard',
          description: 'The text to show in the toast upon copying',
        },
      ]}
    >
      <>
        <ComponentSection>
          <>
            <CopyableAddress
              address="0xec8bfc8637247cee680444ba1e25fa5e151ba342"
              shorten={false}
            />
            <CodeBlock>{`<CopyableAddress address="0xec8bfc8637247cee680444ba1e25fa5e151ba342" shorten={false} />`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <CopyableAddress
              address="0xec8bfc8637247cee680444ba1e25fa5e151ba342"
              useENS
            />
            <CodeBlock>{`<CopyableAddress address="0xec8bfc8637247cee680444ba1e25fa5e151ba342" useENS />`}</CodeBlock>
          </>
        </ComponentSection>
      </>
    </ComponentPageLayout>
  )
}
export default ComponentDocumentation
