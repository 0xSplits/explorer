import React from 'react'

import { Metadata } from 'next'

import PageComponent from '~/app/addresses/addresses-page'
import { getPageMetadata } from '~/utils/metadata'

function Page() {
  return <PageComponent />
}

export const metadata: Metadata = getPageMetadata({
  title: 'Address Book',
  description: 'Protocol address book',
  ogImageUrl: `/api/og/?title=Address%20Book`,
})

export default Page
