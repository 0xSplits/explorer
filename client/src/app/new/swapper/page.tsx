import React from 'react'

import { Metadata } from 'next'

import PageComponent from '~/app/new/swapper/new-swapper-page'
import { CHAIN_INFO, SupportedChainId } from '~/constants/chains'
import { getPageMetadata } from '~/utils/metadata'

function Page() {
  return <PageComponent />
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ chainId?: string }>
}): Promise<Metadata> {
  const { chainId: chainIdParam } = await searchParams
  const chainId = chainIdParam ? parseInt(chainIdParam) : 1
  const chain = CHAIN_INFO[chainId as SupportedChainId]

  return getPageMetadata({
    title: 'New Swapper',
    description: `Swap earnings before you receive them on ${chain?.label}`,
    ogImageUrl: `/api/og/?title=Swapper`,
  })
}

export default Page
