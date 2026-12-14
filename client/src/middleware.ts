import { NextRequest, NextResponse } from 'next/server'

import {
  AMPLITUDE_EVENTS_PATH,
  AMPLITUDE_REMOTE_CONFIG_PATH,
} from '~/constants/amplitudeProxy'

const getAmplitudeUrl = (pathname: string): string | undefined => {
  if (pathname === AMPLITUDE_EVENTS_PATH)
    return 'https://api2.amplitude.com/2/httpapi'

  const remoteConfigPrefix = `${AMPLITUDE_REMOTE_CONFIG_PATH}/`
  if (!pathname.startsWith(remoteConfigPrefix)) return undefined
  // With trailingSlash on, Next.js redirects the SDK's request to a path that ends in a slash. Amplitude's path has none.
  const apiKey = pathname.slice(remoteConfigPrefix.length).replace(/\/$/, '')
  return `https://sr-client-cfg.amplitude.com/config/${apiKey}`
}

// Ad blockers drop requests to Amplitude's hosts, so the SDK in utils/tracking.ts sends them to these same-origin paths instead.
export const middleware = (request: NextRequest): NextResponse => {
  const amplitudeUrl = getAmplitudeUrl(request.nextUrl.pathname)
  if (!amplitudeUrl) return NextResponse.next()

  // These requests are same-origin, so the browser attaches the cookies of this host and the full page URL as the referer.
  // The cookies include the session token, and the URL of the sign-in page includes the sign-in token. Amplitude must not receive either.
  const headers = new Headers(request.headers)
  headers.delete('cookie')
  headers.delete('referer')

  const destination = new URL(amplitudeUrl)
  destination.search = request.nextUrl.search
  return NextResponse.rewrite(destination, { request: { headers } })
}

export const config = {
  // Next.js reads the matcher at build time, so it repeats AMPLITUDE_PROXY_PATH as a literal.
  matcher: '/hub/:path*',
}
