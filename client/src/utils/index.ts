import {
  splitMainEthereumAbi,
  splitMainPolygonAbi,
} from '@0xsplits/splits-sdk/constants/abi'
import { some } from 'lodash'

import {
  SUPPORTED_CHAINS,
  SupportedChainId,
  CHAIN_INFO,
  TESTNETS,
  SPLIT_MAIN_ETHEREUM_ABI_CHAINS,
  FULL_CHAIN_SUPPORT_LIST,
  L2_CHAINS,
} from '~/constants/chains'
import { addSentryBreadcrumb } from '~/utils/errors'

export const isSupportedChainId = (
  chainId: number | undefined | null,
): chainId is SupportedChainId => {
  if (chainId === undefined || chainId === null) return false
  return (
    FULL_CHAIN_SUPPORT_LIST.filter((chain) => chain.id === chainId).length > 0
  )
}

export const isL2ChainId = (chainId: number | undefined | null): boolean => {
  if (chainId === undefined || chainId === null) return false
  return L2_CHAINS.some((chain) => chain.id === chainId)
}

export const isTestnet = (chainId: number): boolean =>
  TESTNETS.some((chain) => chain.id === chainId)

export const supportedNetworkNames = SUPPORTED_CHAINS.reduce(
  (acc, chain) => {
    acc[chain.id] = CHAIN_INFO[chain.id].label
    return acc
  },
  {} as Record<SupportedChainId, string>,
)

export const getChainIdRank = (chainId: SupportedChainId): number => {
  return SUPPORTED_CHAINS.findIndex((c) => c.id === chainId)
}

export const sortChainIds = (
  chainIds: SupportedChainId[],
): SupportedChainId[] => {
  return [...chainIds].sort((a, b) => {
    return getChainIdRank(a) - getChainIdRank(b)
  })
}

export const getAllChainIds = (testnetMode: boolean): SupportedChainId[] => {
  const allChainIds: SupportedChainId[] = SUPPORTED_CHAINS.map(
    (chain) => chain.id as SupportedChainId,
  )

  return sortChainIds(
    allChainIds.filter((chainId) => isTestnet(chainId) === testnetMode),
  )
}

export const parseChainId = (chainId: string): SupportedChainId => {
  const num = parseInt(chainId)
  if (!isSupportedChainId(num)) {
    throw new Error(`Invalid chainId: ${chainId}`)
  }
  return num as SupportedChainId
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const customStringify = (val: any): string => {
  addSentryBreadcrumb('custom stringify')
  return JSON.stringify(val, (_, value) =>
    typeof value === 'bigint' ? value.toString() : value,
  )
}

export const getSplitMainAbi = (chainId: number) => {
  if (some(SPLIT_MAIN_ETHEREUM_ABI_CHAINS, (c) => c.id === chainId)) {
    return splitMainEthereumAbi
  } else {
    return splitMainPolygonAbi
  }
}

export const getDomainFromUrl = (url: string): string => {
  const parsedUrl = new URL(url) // Throws if invalid URL
  const hostname = parsedUrl.hostname
  // Removes any potential leading 'www.'
  const simpleHostname = hostname.replace(/^www\./, '')
  return simpleHostname
}

export const asyncForEach = async <T>(
  items: T[],
  callback: (item: T, index: number) => Promise<void>,
  options: { executionMode: 'parallel' | 'sequential' } = {
    executionMode: 'parallel',
  },
) => {
  if (options.executionMode === 'parallel') {
    await Promise.all(items.map((item, index) => callback(item, index)))
  } else if (options.executionMode === 'sequential') {
    await items.reduce(async (promise, item, index) => {
      await promise
      return callback(item, index)
    }, Promise.resolve())
  }
}

export function areSetsEquals<T>(setA: Set<T>, setB: Set<T>): boolean {
  if (setA.size !== setB.size) {
    return false
  }

  return Array.from(setA).every((elem) => setB.has(elem))
}
