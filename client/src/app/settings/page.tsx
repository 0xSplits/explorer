import React from 'react'

import { Metadata } from 'next'

import PageComponent from '~/app/settings/settings-page'
import { getPageMetadata } from '~/utils/metadata'

function Page() {
  return <PageComponent />
}

export const metadata: Metadata = getPageMetadata({
  title: 'Settings',
  description: 'Account settings for the protocol explorer',
  ogImageUrl: `/api/og/?title=Settings`,
})

export default Page
