import React from 'react'

import { NextRequest } from 'next/server'

import { Statement, generateImage } from '~/components/metadata/OpengraphImage'
import { getGlobalStatementMetadata } from '~/utils/metadata'

export const runtime = 'edge'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ statement: string }> },
) {
  const { statement: statementId } = await params
  if (!req.url) throw new Error('Could not get url')

  const statement = await getGlobalStatementMetadata(statementId)
  return generateImage(<Statement statement={statement} />)
}
