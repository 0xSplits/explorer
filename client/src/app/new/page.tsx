import React from 'react'

import { Metadata } from 'next'

import PageComponent from '~/app/new/new-page'
import { getPageMetadata } from '~/utils/metadata'

function Page() {
  return <PageComponent />
}

export const metadata: Metadata = getPageMetadata({
  title: 'New contract',
  description: 'Create a new payment flow',
  ogImageUrl: `/api/og/?title=${encodeURIComponent('New contract')}`,
})

export default Page
