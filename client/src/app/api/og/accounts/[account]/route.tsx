import React from 'react'

import { NextRequest } from 'next/server'
import { isAddress } from 'viem'
import { mainnet } from 'viem/chains'

import { Account, generateImage } from '~/components/metadata/OpengraphImage'
import { CHAIN_INFO, SupportedChainId } from '~/constants/chains'
import { isSupportedChainId } from '~/utils'
import { displayAccountType, getHslColor } from '~/utils/display'
import { getAccountMetadata } from '~/utils/metadata'

export const runtime = 'edge'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ account: string }> },
) {
  const { account: address } = await params

  if (!req.url) throw new Error('Could not get url')

  const { searchParams } = new URL(req.url)
  const chainIdParam = searchParams.get('chainId')
  const chainId = chainIdParam ? parseInt(chainIdParam) : mainnet.id
  const chain = CHAIN_INFO[chainId as SupportedChainId]

  const metadata =
    isAddress(address) &&
    isSupportedChainId(chainId) &&
    (await getAccountMetadata({ address, chainId }))

  if (!metadata) {
    return generateImage(
      <Account
        color={'#CB5CF2'}
        type={'¯\\_(ツ)_/¯'}
        name={'Account not found'}
        subtitleValue={''}
        subtitleText={''}
        chainLogoUrl={chain?.logoUrl}
      />,
    )
  }

  const action = searchParams.get('action')
  const titlePrepend =
    (action === 'edit' && 'Edit: ') ||
    (action === 'transfer' && 'Transfer: ') ||
    ''

  if (metadata.account) {
    return generateImage(
      <Account
        color={getHslColor(address, 0)}
        type={displayAccountType(
          metadata.account.type,
          metadata.account.parentEntityType,
        )}
        name={`${titlePrepend}${metadata.displayName}`}
        subtitleValue={metadata.subtitle?.value}
        subtitleText={metadata.subtitle?.text}
        chainLogoUrl={chain.logoUrl}
      />,
    )
  } else {
    return generateImage(
      <Account
        color={'#CB5CF2'}
        type={'¯\\_(ツ)_/¯'}
        name={'Account not found'}
        subtitleValue={''}
        subtitleText={''}
        chainLogoUrl={chain?.logoUrl}
      />,
    )
  }
}
