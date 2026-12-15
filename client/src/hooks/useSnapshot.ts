import { useQuery } from '@tanstack/react-query'

import { SupportedChainId } from '~/constants/chains'
import { loadSnapshot } from '~/subgraph'

// Where the database snapshot ends on a chain, for example "block 21,394,512
// (Dec 11, 2026)". Undefined while loading, or if the snapshot has no data for
// the chain.
export function useSnapshotAsOf(
  chainId?: SupportedChainId,
): string | undefined {
  const { data } = useQuery({
    queryKey: ['snapshot'],
    queryFn: loadSnapshot,
    staleTime: Infinity,
  })

  const snapshot = chainId ? data?.[chainId] : undefined
  if (!snapshot) return

  const date = new Date(snapshot.latestTimestamp * 1000).toLocaleDateString(
    undefined,
    { year: 'numeric', month: 'short', day: 'numeric' },
  )
  return `block ${snapshot.latestBlock.toLocaleString()} (${date})`
}
