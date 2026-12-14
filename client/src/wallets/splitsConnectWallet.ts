import { Wallet, WalletDetailsParams } from '@rainbow-me/rainbowkit'
import { EIP1193Provider } from 'viem'
import { createConnector } from 'wagmi'
import { injected } from 'wagmi/connectors'

const SPLITS_CONNECT_RDNS = 'org.splits.teams.connect'
const SPLITS_CONNECT_CHROME_STORE_URL =
  'https://chromewebstore.google.com/detail/splits/ghfacfafnbcgkielpaeifdpoggfeakif'

const getSplitsConnectDownloadUrl = () => {
  const url = new URL(SPLITS_CONNECT_CHROME_STORE_URL)
  url.searchParams.set('utm_source', 'explorer-connect-dialog')
  url.searchParams.set('utm_medium', 'explorer')
  return url.toString()
}

type SplitsConnectWindow = Window & {
  splitsEthereum?: EIP1193Provider
}

type ProviderAnnouncement = CustomEvent<{
  info: { rdns: string }
  provider: EIP1193Provider
}>

let announcedProvider: EIP1193Provider | undefined

const discoverSplitsConnectProvider = () => {
  if (typeof window === 'undefined' || announcedProvider) return

  const handleProviderAnnouncement = (event: Event) => {
    const { info, provider } = (event as ProviderAnnouncement).detail
    if (info.rdns === SPLITS_CONNECT_RDNS) announcedProvider = provider
  }

  window.addEventListener(
    'eip6963:announceProvider',
    handleProviderAnnouncement,
  )
  window.dispatchEvent(new Event('eip6963:requestProvider'))
}

const getSplitsConnectProvider = () =>
  announcedProvider ??
  (typeof window === 'undefined'
    ? undefined
    : (window as SplitsConnectWindow).splitsEthereum)

discoverSplitsConnectProvider()

export const splitsConnectWallet = (): Wallet => ({
  id: SPLITS_CONNECT_RDNS,
  name: 'Splits Connect',
  rdns: SPLITS_CONNECT_RDNS,
  iconUrl: '/wallets/splits-connect.svg',
  iconBackground: '#fff',
  // Provider discovery runs before RainbowKit creates this static wallet. When
  // the extension is absent, RainbowKit uses the download URL instead of
  // attempting a connection that can never resolve.
  installed: Boolean(getSplitsConnectProvider()),
  downloadUrls: {
    browserExtension: getSplitsConnectDownloadUrl(),
    chrome: getSplitsConnectDownloadUrl(),
  },
  createConnector: ({ rkDetails }: WalletDetailsParams) => {
    const connector = injected({
      target: {
        id: SPLITS_CONNECT_RDNS,
        name: 'Splits Connect',
        provider: getSplitsConnectProvider,
      },
    })

    return createConnector((config) => ({
      ...connector(config),
      ...rkDetails,
      // Prefer Splits Connect over RainbowKit's dynamic recent-wallet ordering.
      // Installed EIP-6963 wallets may still be ordered by provider discovery.
      groupIndex: -1,
      rdns: SPLITS_CONNECT_RDNS,
    }))
  },
})
