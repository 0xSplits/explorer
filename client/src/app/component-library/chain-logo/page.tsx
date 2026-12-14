'use client'

import React from 'react'

import CodeBlock from '~/app/component-library/CodeBlock'
import ComponentPageLayout from '~/app/component-library/ComponentPageLayout'
import ComponentSection from '~/app/component-library/ComponentSection'
import ChainLogo from '~/components/ChainLogo'
import { getExplorerAddressLinkChainId } from '~/utils/addresses'

const ComponentDocumentation = () => {
  return (
    <ComponentPageLayout
      title="Chain Logo"
      subtitle="Display chain icons with optional name label."
      propsData={[
        {
          name: 'chainId',
          type: 'SupportedChainId',
          default: '',
          description: 'The chain ID to display',
        },
        {
          name: 'chainIds',
          type: 'SupportedChainId[]',
          default: '',
          description:
            'The chain IDS to display, only works if chainId is not set.',
        },
        {
          name: 'size',
          type: 'sm | md | lg | xl',
          default: 'md',
          description: '',
        },
        {
          name: 'withLabel',
          type: 'boolean',
          default: 'false',
          description: 'Add the chain name next to the icon',
        },
        {
          name: 'expandable',
          type: 'boolean',
          default: 'false',
          description:
            'Hover over chains to splay them. Only works with chainIds set',
        },
        {
          name: 'limit',
          type: 'number',
          default: '3',
          description: 'Visually truncate the chain logos to this number',
        },
        {
          name: 'accountAddress',
          type: 'IAddress',
          default: '',
          description:
            'Allows you to click on a chain logo to view a specific address on that chain explorer',
        },
        {
          name: 'getExpandableLink',
          type: '(address, chainId) => string',
          default: '',
          description:
            'Should return the URL to view an address on an explorer',
        },
      ]}
    >
      <>
        <ComponentSection>
          <>
            <div className="flex space-x-4">
              <ChainLogo size="sm" chainId={1} />
              <ChainLogo size="md" chainId={1} />
              <ChainLogo size="lg" chainId={1} />
              <ChainLogo size="xl" chainId={1} />
            </div>
            <CodeBlock>
              {`<ChainLogo size="sm" chainId={1} />
<ChainLogo size="md" chainId={1} />
<ChainLogo size="lg" chainId={1} />
<ChainLogo size="xl" chainId={1} />`}
            </CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <ChainLogo withLabel chainId={1} />
            <CodeBlock>{`<ChainLogo withLabel chainId={1} />`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <ChainLogo size="lg" withLabel chainId={10} />
            <CodeBlock>{`<ChainLogo size="lg" withLabel chainId={10} />`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <ChainLogo chainIds={[1, 10, 137]} />
            <CodeBlock>{`<ChainLogo chainIds={[1, 10, 137]} />`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <ChainLogo
              chainIds={[1, 10, 137]}
              expandable
              accountAddress={'0x000000000000000000000000000000000000dead'}
              getExpandableLink={getExplorerAddressLinkChainId}
            />

            <CodeBlock>
              {`<ChainLogo
  chainIds={[1, 10, 137]}
  expandable
  accountAddress={'0x000000000000000000000000000000000000dead'}
  getExpandableLink={getExplorerAddressLinkChainId}
  />`}
            </CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <ChainLogo chainIds={[1, 10, 137, 8453]} limit={1} />
            <CodeBlock>
              {`<ChainLogo chainIds={[1, 10, 137, 8453]} limit={1} />`}
            </CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection>
          <>
            <ChainLogo size={'lg'} chainIds={[1]} />
            <p>Note: this adds the tooltip.</p>
            <CodeBlock>{`<ChainLogo size={'lg'} chainIds={[1]} />`}</CodeBlock>
          </>
        </ComponentSection>
      </>
    </ComponentPageLayout>
  )
}

export default ComponentDocumentation
