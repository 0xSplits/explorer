import React from 'react'

import { Metadata } from 'next'

import PageComponent from '~/app/dashboard-page'
import { getPageMetadata } from '~/utils/metadata'

function Page() {
  return <PageComponent />
}

export const metadata: Metadata = getPageMetadata({
  title: 'Splits protocol explorer',
  description:
    'Create and manage Split, Waterfall, and Swapper contracts. Battle-tested, audited smart contracts for payment flows, widely available across the EVM.',
  ogImageUrl: `/api/og/?title=${encodeURIComponent('Protocol explorer')}`,
})

export default Page
