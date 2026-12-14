import React from 'react'

import { Metadata } from 'next'

import PageComponent from '~/app/accounts/[account]/transfer/transfer-page'
import { generateAccountPageMetadata } from '~/utils/metadata.server'

async function Page({ params }: { params: Promise<{ account: string }> }) {
  return <PageComponent params={await params} />
}

type Props = {
  params: Promise<{ account: string }>
  searchParams: Promise<{ chainId?: string }>
}

export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  return generateAccountPageMetadata({
    params: await params,
    searchParams: await searchParams,
    action: 'transfer',
  })
}

export default Page
