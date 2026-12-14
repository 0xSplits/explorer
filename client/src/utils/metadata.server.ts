'use server'

import { Metadata } from 'next'
import { cookies } from 'next/headers'

import { SPLITS_AUTH_TOKEN_COOKIE } from '~/constants/cookies'
import {
  AccountMetadataProps as InternalAccountMetadataProps,
  ExtendedAccountMetadataProps,
  internalGenerateAccountMetadata,
} from '~/utils/metadata'

export type AccountMetadataProps = InternalAccountMetadataProps

// This function is meant to be run inside a `generateMetadata` function, which exists in the context
// of nextjs server functions. One of their rules is that cookies can't be used outside of the context
// of a server file (a file with a "use server" header), so this file is required for that.

// We can't transform utils/metadata into a server file because nextjs requires every exported function
// inside a server file to be async (" × Server actions must be async functions"), which breaks many
// of the functions in that file. So this file is required as a bridge between those routes and our
// current metadata utils.
export const generateAccountPageMetadata = async ({
  params,
  searchParams,
  action,
}: Omit<
  ExtendedAccountMetadataProps,
  'authTokenHeader'
>): Promise<Metadata> => {
  const cookieStore = await cookies()
  const authTokenHeader = cookieStore.get(SPLITS_AUTH_TOKEN_COOKIE.name)?.value

  return await internalGenerateAccountMetadata({
    params,
    searchParams,
    action,
    authTokenHeader,
  })
}
