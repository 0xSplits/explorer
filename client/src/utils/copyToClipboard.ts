import { toast } from 'sonner'

import { IAccountType, ISplit } from '~/types'

export async function copyToClipboard(
  text: string,
  successMsg?: string,
): Promise<void> {
  await navigator.clipboard.writeText(text)
  if (successMsg) {
    toast.success(successMsg)
  }
}

export async function copyAddressToClipboard(
  account: IAccountType,
): Promise<void> {
  copyToClipboard(account.address.toString(), 'Address copied!')
}

export async function copyUrlToClipboard(split: ISplit): Promise<void> {
  copyToClipboard(
    `${window.location.origin}/accounts/${split.address}`,
    'URL copied!',
  )
}

export async function copyEmbedToClipboard(split: ISplit): Promise<void> {
  copyToClipboard(
    `<iframe src="${window.location.origin}/embed/${split.address}" width="100%" height="100%" frameorder="0" allowtransparency="true"></iframe>`,
    'Embed code copied!',
  )
}
