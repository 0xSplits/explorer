import React from 'react'

import { Metadata } from 'next'

import PageComponent from '~/app/statements/statements-page'
import { getPageMetadata } from '~/utils/metadata'

function Page() {
  return <PageComponent />
}

export const metadata: Metadata = getPageMetadata({
  title: 'Statements',
  description: 'Custom earnings statements for your wallets',
  ogImageUrl: `/api/og/?title=Statements`,
})

export default Page
