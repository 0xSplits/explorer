'use client'

import React from 'react'

import CodeBlock from '~/app/component-library/CodeBlock'
import ComponentPageLayout from '~/app/component-library/ComponentPageLayout'
import ComponentSection from '~/app/component-library/ComponentSection'
import Token from '~/components/Token'

const ComponentDocumentation = () => {
  return (
    <ComponentPageLayout
      title="Token"
      subtitle="Display amounts of tokens, with different levels of specificity."
      propsData={[
        {
          name: 'address',
          type: 'string',
          default: '0x00...000 (native currency)',
          description: 'The address of the token',
        },
        {
          name: 'amount',
          type: 'bigint',
          default: '',
          description:
            'The raw amount of the token. The actual amount will be determined based on the resolved number of decimals.',
        },
        {
          name: 'chainId',
          type: 'SupportedChainId',
          default: '',
          description: 'The chain to search for the token',
        },
        {
          name: 'hasIcon',
          type: 'boolean',
          default: '',
          description: 'Show the icon to the left of the amount',
        },
        {
          name: 'hasSymbol',
          type: 'boolean',
          default: '',
          description: 'Show the symbol to the right of the amount',
        },
        {
          name: 'displayUSD',
          type: 'boolean',
          default: '',
          description: 'Display the approximate USD amount',
        },
        {
          name: 'tokenMetadata',
          type: 'TokenDisplayMetadata',
          default: '',
          description:
            "Explicitly set the logoUri and symbol instead of looking it up. Use if you've already resolved the metadata",
        },
        {
          name: 'normalizedAmount',
          type: 'boolean',
          default: '',
          description: 'Hard-code a token amount (used with tokenMetadata)',
        },
        {
          name: 'hasExplorerLink',
          type: 'boolean',
          default: '',
          description:
            'Allow the token to be clicked in order to view on chain explorer',
        },
      ]}
    >
      <>
        <ComponentSection title="Chain logo only">
          <>
            <Token chainId={1} />
            <CodeBlock>{`<Token chainId={1} />`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection title="Logo with symbol">
          <>
            <Token chainId={56} hasSymbol />
            <CodeBlock>{`<Token chainId={56} hasSymbol />`}</CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection title="Amount only">
          <>
            <Token
              chainId={10}
              hasIcon={false}
              amount={1000000000000000n}
              address="0x4200000000000000000000000000000000000042"
            />
            <CodeBlock>
              {`<Token
  chainId={10}
  hasIcon={false}
  amount={1000000000000000n}
  address="0x4200000000000000000000000000000000000042"
/>`}
            </CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection title="Logo and amount">
          <>
            <Token
              chainId={8453}
              address="0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"
              hasExplorerLink
              hasIcon
              amount={10000n}
            />
            <CodeBlock>
              {`<Token
  chainId={8453}
  address="0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"
  hasExplorerLink
  hasIcon
  amount={10000n}
/>`}
            </CodeBlock>
          </>
        </ComponentSection>
        <ComponentSection title="Token metadata">
          <>
            <Token
              tokenMetadata={{
                address: '0x0000000000000000000000000000000000000000',
                logoUri:
                  'https://assets.trustwalletapp.com/blockchains/ethereum/info/logo.png',
                symbol: 'ETH',
              }}
              normalizedAmount={2}
            />
            <CodeBlock>
              {`<Token
  tokenMetadata={{
    address: '0x0000000000000000000000000000000000000000',
    logoUri:
      'https://assets.trustwalletapp.com/blockchains/ethereum/info/logo.png',
    symbol: 'ETH',
  }}
  normalizedAmount={2}
/>`}
            </CodeBlock>
          </>
        </ComponentSection>
      </>
    </ComponentPageLayout>
  )
}

export default ComponentDocumentation
