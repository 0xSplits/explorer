import React from 'react'

import { Metadata } from 'next'

import PageComponent from '~/app/new/split/new-split-page'
import { CHAIN_INFO, SupportedChainId } from '~/constants/chains'
import { getPageMetadata } from '~/utils/metadata'

function Page() {
  return <PageComponent />
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ chainId?: string; type?: 'liquid' }>
}): Promise<Metadata> {
  const { chainId: chainIdParam, type } = await searchParams
  const chainId = chainIdParam ? parseInt(chainIdParam) : 1
  const chain = CHAIN_INFO[chainId as SupportedChainId]

  if (type === 'liquid') {
    return getPageMetadata({
      title: 'New Liquid Split',
      description: `Make future earnings tradable on ${chain?.label}`,
      ogImageUrl: `/api/og/?title=${encodeURIComponent('Liquid Split')}`,
    })
  }

  return getPageMetadata({
    title: 'New Split',
    description: `Split earnings among multiple wallets on ${chain?.label}`,
    ogImageUrl: `/api/og/?title=Split`,
  })
}

export default Page
