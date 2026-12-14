import { isEmpty } from 'lodash'
import { Metadata } from 'next'
import { isAddress } from 'viem'

import { CHAIN_INFO, SupportedChainId } from '~/constants/chains'
import { loadAccount } from '~/subgraph'
import { BackendStatement, IAccountType, IAddress } from '~/types'
import { isSupportedChainId } from '~/utils'
import { validateSplit, validateSwapper } from '~/utils/account'
import { shortenAddress, shortenENS } from '~/utils/addresses'
import { displayAccountType, displayVestingPeriod } from '~/utils/display'
import { reverseENSLookup } from '~/utils/ens'
import { CLIENT_ORIGIN, getPathWithParams } from '~/utils/requests'
import { getReadPublicClient } from '~/utils/requests'
import { isSplit, isSplitSponsor } from '~/utils/splits'
import { getTokenData } from '~/utils/tokens'

export const OG_IMAGE_SIZE = {
  width: 1200,
  height: 630,
}

async function fetchApi<ResponseType>(
  path: string,
  authTokenHeader?: string,
): Promise<ResponseType | undefined> {
  const fetchConfig = {
    headers: {
      Origin: CLIENT_ORIGIN, // set origin header to avoid CORS error
      'cache-control': 'no-store',
      ...(authTokenHeader ? { Authorization: authTokenHeader } : {}),
    },
  }
  // must use fetch instead of axios in nextjs edge runtime
  const response = await fetch(
    `${process.env.SERVER_ORIGIN}${path}`,
    fetchConfig,
  )

  if (!response.ok) {
    // TODO: log error to sentry?
    // throw new Error(response.statusText
    return undefined
  }

  return response.json() as Promise<ResponseType>
}

const getGlobalLabel = async (address: string, chainId: number) => {
  const pathWithParams = getPathWithParams(`/api/public/labels`, {
    chain: chainId,
    addresses: address,
  })
  const result = await fetchApi<{
    labels: { address: string; label: string }[]
  }>(pathWithParams)
  return result?.labels[0]
}

export const getGlobalStatementMetadata = async (statementId: string) => {
  const path = `/api/public/statements/metadata/${statementId}`
  const result = await fetchApi<{ statement: BackendStatement }>(path)
  return result?.statement
}

export async function getSubtitle(
  account: IAccountType,
  chainId: SupportedChainId,
): Promise<{ text: string; value: string } | undefined> {
  switch (account.type) {
    case 'user':
      return
    case 'split':
    case 'splitV2':
    case 'splitV2o1':
    case 'splitV2o2':
      return {
        text: 'Recipients',
        value: account.recipients.length.toString(),
      }
    case 'swapper': {
      const readPublicClient = getReadPublicClient(chainId)
      const tokenData = await getTokenData(
        chainId,
        account.tokenToBeneficiary,
        readPublicClient,
      ).catch(() => {
        return undefined
      })
      return tokenData
        ? { text: 'Output Tokens', value: tokenData.symbol }
        : undefined
    }
    case 'waterfall':
      return {
        text: 'Tranches',
        value: account.tranches.length.toString(),
      }
    case 'liquidSplit':
      return {
        text: 'Recipients',
        value: account.holders.length.toString(),
      }
    case 'passThroughWallet': {
      if (account.parentEntityType === 'diversifier') {
        const passThroughAccount = await loadAccount(
          account.passThroughAccount,
          chainId,
        )
        const split = validateSplit(passThroughAccount)
        if (!split) return

        const readPublicClient = getReadPublicClient(chainId)
        const tokenSymbols = new Set(
          await Promise.all(
            split.recipients.map(async (recipient) => {
              return loadAccount(recipient.address, chainId)
                .then((account) => {
                  const swapper = validateSwapper(account)
                  if (!swapper) return

                  return swapper.tokenToBeneficiary
                })
                .then((token) => {
                  if (!token) return
                  return getTokenData(chainId, token, readPublicClient).then(
                    ({ symbol }) => symbol,
                  )
                })
            }),
          ),
        )
        return {
          text: 'Output tokens',
          value: Array.from(tokenSymbols)
            .filter((s) => !isEmpty(s))
            .join(', '),
        }
      } else {
        return undefined
      }
    }
    case 'vesting': {
      return {
        text: 'Vesting period',
        value: displayVestingPeriod(account.vestingPeriod),
      }
    }
  }
}

export type AccountMetadataProps = {
  params: { account: string }
  searchParams: { chainId?: string }
}

export type ExtendedAccountMetadataProps = AccountMetadataProps & {
  action?: 'edit' | 'transfer' | undefined
  authTokenHeader: string | undefined
}

export async function internalGenerateAccountMetadata({
  params,
  searchParams,
  action,
}: ExtendedAccountMetadataProps): Promise<Metadata> {
  const { account: address } = params

  const chainId = searchParams.chainId ? parseInt(searchParams.chainId) : 1

  const accountMetadata =
    isAddress(address) &&
    isSupportedChainId(chainId) &&
    (await getAccountMetadata({ address, chainId }))

  const chain = CHAIN_INFO[chainId as SupportedChainId]
  if (!accountMetadata)
    return getPageMetadata({
      title: 'Account not found',
      description: `¯\\_(ツ)_/¯ on ${chain?.label ?? chainId}`,
      ogImageUrl: `/api/og/accounts/${address}/?chainId=${chainId}`,
    })

  const title = accountMetadata.displayName

  if (accountMetadata.account) {
    const description = `${
      accountMetadata.isSponsor ? '♥ ' : ''
    }${displayAccountType(
      accountMetadata.account.type,
      accountMetadata.account.parentEntityType,
    )} on ${chain?.label}`

    const titlePrepend =
      (action === 'edit' && 'Edit: ') ||
      (action === 'transfer' && 'Transfer: ') ||
      ''
    return getPageMetadata({
      title: `${titlePrepend}${title}`,
      description,
      ogImageUrl: `/api/og/accounts/${address}/?chainId=${chainId}${
        action ? `&action=${action}` : ''
      }`,
    })
  } else {
    return getPageMetadata({
      title: 'Account not found',
      description: `¯\\_(ツ)_/¯ on ${chain.label}`,
      ogImageUrl: `/api/og/accounts/${address}/?chainId=${chainId}`,
    })
  }
}

export async function getAccountMetadata({
  address,
  chainId,
}: {
  address: IAddress
  chainId: SupportedChainId
}): Promise<
  | {
      displayName: string
      isSponsor: boolean
      account?: IAccountType
      subtitle?: { text: string; value: string }
    }
  | undefined
> {
  const [account, ens, labelResponse] = await Promise.all([
    loadAccount(address, chainId, true),
    reverseENSLookup([{ address, chainId }]),
    getGlobalLabel(address, chainId),
  ])

  if (!account) return

  const displayName =
    labelResponse?.label ?? shortenENS(ens && ens[0]) ?? shortenAddress(address)

  const isSponsor =
    (isSplit(account) || account.type === 'liquidSplit') &&
    isSplitSponsor(account)

  const subtitle = await getSubtitle(account, chainId)

  return { displayName, account, isSponsor, subtitle }
}

export function getPageMetadata({
  title,
  description,
  ogImageUrl,
}: {
  title: string
  description?: string
  ogImageUrl: string
}): Metadata {
  return {
    title,
    description,
    openGraph: {
      description,
      siteName: 'explorer.splits.org',
      type: 'website',
      images: [
        {
          url: ogImageUrl,
          ...OG_IMAGE_SIZE,
          alt: title,
        },
      ],
    },
  }
}
