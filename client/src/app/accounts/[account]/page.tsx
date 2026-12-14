import React from 'react'

import { Metadata } from 'next'

import PageComponent from '~/app/accounts/[account]/account-page'
import {
  AccountMetadataProps,
  generateAccountPageMetadata,
} from '~/utils/metadata.server'

async function Page({
  params,
}: {
  params: Promise<AccountMetadataProps['params']>
}) {
  return <PageComponent params={await params} />
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<AccountMetadataProps['params']>
  searchParams: Promise<AccountMetadataProps['searchParams']>
}): Promise<Metadata> {
  return generateAccountPageMetadata({
    params: await params,
    searchParams: await searchParams,
  })
}

export default Page
