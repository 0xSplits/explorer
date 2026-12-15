import React from 'react'

import Link from '~/components/Link'
import Message from '~/components/Message'
import { CHAIN_INFO, SupportedChainId } from '~/constants/chains'
import { useSnapshotAsOf } from '~/hooks/useSnapshot'

const WITHDRAW_GUIDE_URL =
  'https://github.com/0xSplits/protocol/blob/main/guides/withdraw.md'

// Balances here come from the indexer snapshot, not from the chain.
const SnapshotNotice = ({
  chainId,
}: {
  chainId: SupportedChainId
}): JSX.Element => {
  const asOf = useSnapshotAsOf(chainId)

  return (
    <Message variant="info" className="mt-4">
      <p>
        Balances are from the indexer snapshot
        {asOf ? `, as of ${CHAIN_INFO[chainId].label} ${asOf}` : ''}. Credits
        since then are missing, and credits withdrawn since then may still show.
        To check or withdraw live balances, follow the{' '}
        <Link path={WITHDRAW_GUIDE_URL} newTab underline>
          withdraw guide
        </Link>
        .
      </p>
    </Message>
  )
}

export default SnapshotNotice
