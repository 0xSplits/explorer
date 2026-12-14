import * as React from 'react'

import { Metadata } from 'next'

import PageComponent from '~/app/accounts/explore-page'
import { getPageMetadata } from '~/utils/metadata'

function Page() {
  return <PageComponent />
}

export const metadata: Metadata = getPageMetadata({
  title: 'Explore',
  description: 'Discover how people use the protocol today',
  ogImageUrl: '/api/og/?title=Explore',
})

export default Page
