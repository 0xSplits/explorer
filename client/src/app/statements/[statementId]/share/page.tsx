import React from 'react'

import { Metadata } from 'next'

import PageComponent from '~/app/statements/[statementId]/share/public-statement-page'
import { CHAIN_INFO, SupportedChainId } from '~/constants/chains'
import { getGlobalStatementMetadata, getPageMetadata } from '~/utils/metadata'

async function Page({ params }: { params: Promise<{ statementId: string }> }) {
  return <PageComponent params={await params} />
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ statementId?: string }>
}): Promise<Metadata> {
  const { statementId } = await params
  if (!statementId) throw new Error('Could not find statementId')

  const statement = await getGlobalStatementMetadata(statementId)
  if (!statement) {
    return getPageMetadata({
      title: 'Statement not found',
      ogImageUrl: `/api/og/statements/0`,
    })
  }

  let description
  // in case of cached server responses after multi-chain migration
  if (statement.chains) {
    if (statement.chains.length === 1) {
      const chain = CHAIN_INFO[statement.chains[0] as SupportedChainId]
      description = `Earning statement on ${chain.label}`
    } else {
      description = `Earning statement on ${statement.chains.length} chains`
    }
  } else {
    const chain = CHAIN_INFO[parseInt(statement.chain) as SupportedChainId]
    description = `Earning statement on ${chain.label}`
  }

  return getPageMetadata({
    title: statement.name,
    description,
    ogImageUrl: `/api/og/statements/${statement.id}`,
  })
}

export default Page
