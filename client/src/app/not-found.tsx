import React from 'react'

import { Metadata } from 'next'

import PageComponent from '~/app/not-found-page'
import { getPageMetadata } from '~/utils/metadata'

function Page() {
  return <PageComponent />
}

export const metadata: Metadata = getPageMetadata({
  title: 'Page not found',
  description: '',
  ogImageUrl: `/api/og/?title=${encodeURIComponent('Page not found')}`,
})

export default Page
