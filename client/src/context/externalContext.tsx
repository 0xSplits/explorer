'use client'

import React from 'react'

import {
  RainbowKitProvider,
  darkTheme,
  lightTheme,
  DisclaimerComponent,
  Theme,
  getDefaultConfig,
} from '@rainbow-me/rainbowkit'
import {
  phantomWallet,
  injectedWallet,
  metaMaskWallet,
  coinbaseWallet,
  rainbowWallet,
  walletConnectWallet,
  safeWallet,
} from '@rainbow-me/rainbowkit/wallets'
import { merge } from 'lodash'
import { Transport } from 'viem'
import { WagmiProvider, http } from 'wagmi'

import { CHAIN_INFO, FULL_CHAIN_SUPPORT_LIST } from '~/constants/chains'
import { RPC_POLLING_RATE_MS } from '~/constants/splits'
import { CLIENT_ORIGIN } from '~/utils/requests'
import { sanitizeInjectedProviderAccounts } from '~/utils/sanitizeInjectedProviderAccounts'
import { splitsConnectWallet } from '~/wallets/splitsConnectWallet'

// This id should always exist, throw error otherwise
const walletConnectProjectId = process.env.WALLETCONNECT_PROJECT_ID
if (!walletConnectProjectId)
  throw new Error('Walletconnect project id required')

sanitizeInjectedProviderAccounts()

const config = getDefaultConfig({
  // Rainbow settings
  appName: 'Protocol explorer',
  appDescription:
    'Create and manage Split, Waterfall, and Swapper contracts. Battle-tested, audited smart contracts for payment flows, widely available across the EVM.',
  appUrl: CLIENT_ORIGIN,
  appIcon: 'https://explorer.splits.org/favicon.ico',
  wallets: [
    {
      groupName: 'Wallets',
      wallets: [
        splitsConnectWallet,
        injectedWallet,
        metaMaskWallet,
        coinbaseWallet,
        walletConnectWallet,
        rainbowWallet,
        phantomWallet,
        safeWallet,
      ],
    },
  ],
  projectId: walletConnectProjectId,

  // Wagmi settings
  ssr: true, // TODO: cookie storage? https://wagmi.sh/react/guides/ssr
  chains: FULL_CHAIN_SUPPORT_LIST,
  transports: FULL_CHAIN_SUPPORT_LIST.reduce(
    (acc, chain) => {
      acc[chain.id] = http(CHAIN_INFO[chain.id].rpcUrls[0], { batch: true })
      return acc
    },
    {} as { [chainId: number]: Transport },
  ),
  pollingInterval: RPC_POLLING_RATE_MS,
})

export const WagmiProviderWrapper = ({
  children,
}: {
  children: JSX.Element
}) => {
  return <WagmiProvider config={config}>{children}</WagmiProvider>
}

const RainbowDisclaimer: DisclaimerComponent = ({
  Text,
  Link,
}: {
  Text: React.FunctionComponent<{
    children: React.ReactNode
  }>
  Link: React.FunctionComponent<{
    children: React.ReactNode
    href: string
  }>
}) => {
  return (
    <Text>
      <span>
        <span className="font-semibold">Using a Gnosis Safe? </span> Use the{' '}
        <Link href="https://gnosis-safe.io/app/eth:0x90A48D5CF7343B08dA12E067680B4C6dbfE551Be/apps">
          0xSplits Gnosis app
        </Link>{' '}
        or connect using{' '}
        <Link href="https://help.safe.global/en/articles/108235-how-to-connect-a-safe-to-a-dapp-using-walletconnect">
          WalletConnect
        </Link>
        .
      </span>
    </Text>
  )
}

const customLightTheme = merge(
  lightTheme({
    borderRadius: 'small',
    fontStack: 'system',
  }),
  {
    fonts: {
      body: '-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Oxygen, Ubuntu, Cantarell, Fira Sans, Droid Sans, Helvetica Neue, sans-serif',
    },
  } as Theme,
)
const customDarkTheme = merge(
  darkTheme({
    borderRadius: 'small',
    fontStack: 'system',
  }),
  {
    fonts: {
      body: '-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Oxygen, Ubuntu, Cantarell, Fira Sans, Droid Sans, Helvetica Neue, sans-serif',
    },
  } as Theme,
)

export const RainbowProvider = ({ children }: { children: JSX.Element }) => {
  return (
    <RainbowKitProvider
      modalSize={'compact'}
      theme={{
        lightMode: customLightTheme,
        darkMode: customDarkTheme,
      }}
      appInfo={{
        appName: 'Protocol explorer',
        disclaimer: RainbowDisclaimer,
      }}
    >
      {children}
    </RainbowKitProvider>
  )
}
