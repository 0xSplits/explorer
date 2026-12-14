import React, { Suspense } from 'react'

import { Metadata } from 'next'

import App from '~/app/app'
import '~/app/globals.css'
import '~/styles/styles.scss'
import 'react-datepicker/dist/react-datepicker.css'
import LoadingIndicator from '~/components/LoadingIndicator'
import { CLIENT_ORIGIN } from '~/utils/requests'

export default function RootLayout({
  children,
}: {
  children: React.ElementType
}) {
  return (
    <html lang="en">
      <body>
        <Suspense fallback={<LoadingIndicator />}>
          <App>{children}</App>
        </Suspense>
      </body>
    </html>
  )
}

export const metadata: Metadata = {
  metadataBase: new URL(CLIENT_ORIGIN),
  title: {
    default: 'Protocol explorer',
    template: '%s | Protocol explorer',
  },
  openGraph: {
    siteName: 'explorer.splits.org',
    type: 'website',
    images: ['/api/og'],
  },
}
