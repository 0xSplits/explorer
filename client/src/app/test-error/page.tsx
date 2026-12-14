import React from 'react'

import { Metadata } from 'next'

import PageComponent from '~/app/test-error/test-error-page'
import { getPageMetadata } from '~/utils/metadata'

function Page() {
  return <PageComponent />
}

export const metadata: Metadata = getPageMetadata({
  title: 'Test error',
  description: '',
  ogImageUrl: `/api/og/?title=${encodeURIComponent('Test error')}`,
})

export default Page
