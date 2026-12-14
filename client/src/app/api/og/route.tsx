import React from 'react'

import { Basic, generateImage } from '~/components/metadata/OpengraphImage'

export const runtime = 'edge'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const title = searchParams.get('title') ?? ''

  return generateImage(<Basic title={title} />)
}
