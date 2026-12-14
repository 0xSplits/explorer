import React from 'react'

import { Metadata } from 'next'

import PageComponent from '~/app/search/search-page'
import { getPageMetadata } from '~/utils/metadata'

function Page() {
  return <PageComponent />
}

export const metadata: Metadata = getPageMetadata({
  title: 'Search',
  description: 'Search for protocol accounts',
  ogImageUrl: `/api/og/?title=Search`,
})

export default Page
