import { isEmpty, sortBy, zipWith } from 'lodash'
import { createPublicClient, getAddress, http } from 'viem'
import { mainnet } from 'viem/chains'
import { normalize } from 'viem/ens'

import { CHAIN_INFO, SupportedChainId } from '~/constants/chains'
import { PendingCalls } from '~/store/ensSlice'
import { BackendAccount, IAccount } from '~/types'
import { getChainIdRank } from '~/utils'
import { getReadReverseRecordsContract } from '~/utils/reverseRecords'

export const ensPublicClient = createPublicClient({
  chain: mainnet,
  transport: http(
    `https://eth-mainnet.g.alchemy.com/v2/${process.env.ALCHEMY_API_KEY}`,
  ),
})
export const reverseRecords = getReadReverseRecordsContract({
  publicClient: ensPublicClient,
})

export const reverseENSLookup = async (
  accounts: IAccount[],
): Promise<(string | undefined)[] | undefined> => {
  if (!reverseRecords) return

  // Step 1: mainnet reverse resolution
  const ensNames = (await reverseRecords.read.getNames([
    accounts.map((a) => a.address),
  ])) as string[]

  const ensMappings = zipWith(accounts, ensNames, (account, ens) => ({
    account,
    ens,
  }))

  return await Promise.all(
    ensMappings.map(async ({ account, ens }) => {
      const { address, chainId } = account
      try {
        if (isEmpty(ens) || normalize(ens) !== ens) {
          return
        }
      } catch {
        return
      }

      // Step 2: chain forward resolution
      if (CHAIN_INFO[chainId].supportsEns) {
        const coinType = CHAIN_INFO[chainId].ensCoinType
        const chainForwardAddress = await ensPublicClient.getEnsAddress({
          name: normalize(ens),
          coinType: BigInt(coinType),
        })

        if (chainForwardAddress) {
          if (chainForwardAddress.toLowerCase() === address.toLowerCase()) {
            return ens
          } else {
            return
          }
        }
      }

      // Step 3a: mainnet forward resolution
      const mainnetForwardAddress = await ensPublicClient.getEnsAddress({
        name: normalize(ens),
      })
      if (
        !mainnetForwardAddress ||
        mainnetForwardAddress.toLowerCase() !== address.toLowerCase()
      ) {
        return
      }

      // Step 3b: mainnet smart contract check
      const bytecode = await ensPublicClient.getBytecode({ address })
      if (bytecode) {
        return
      }

      return ens
    }),
  )
}

export const getAccountsFromPendingCalls = (
  pendingCalls: PendingCalls,
): IAccount[] => {
  const accounts: IAccount[] = Object.entries(pendingCalls).flatMap(
    ([chainId, calls]) =>
      Object.keys(calls).map((address) => ({
        address: getAddress(address),
        chainId: parseInt(chainId) as SupportedChainId,
      })),
  )

  return accounts
}

export const getHighestPriorityLabel = (
  accounts: BackendAccount[],
): string | undefined => {
  if (accounts.length === 0) {
    return undefined
  }

  if (new Set(accounts.map((a) => a.address)).size !== 1) {
    throw new Error('All accounts must have the same address')
  }

  const sorted = sortBy(accounts, (a) => getChainIdRank(a.chainId))
  const label = sorted.find((a) => a.label)?.label
  return label ?? ''
}
