import React from 'react'

import { ArrowTopRightOnSquareIcon } from '@heroicons/react/20/solid'

import { SupportedChain } from '~/constants/chains'
import { getExplorerTransactionLink } from '~/utils/addresses'

export const WalletApprovalPendingMessage = ({
  message,
}: {
  message: string
}): JSX.Element => {
  return (
    <div className="text-sm">
      <div>{message}</div>
      <div className="text-gray-400">Waiting for wallet approval</div>
    </div>
  )
}

export const TransactionPendingMessage = ({
  chain,
  message,
  transactionId,
}: {
  chain: SupportedChain | undefined
  message: string
  transactionId: string
}): JSX.Element => {
  const explorerLink = getExplorerTransactionLink(transactionId, chain)
  return (
    <div className="text-sm">
      <div>{message}</div>
      <a
        href={explorerLink}
        target="_blank"
        rel="noreferrer"
        className="flex items-center text-gray-400"
      >
        View transaction
        <ArrowTopRightOnSquareIcon className="ml-1 h-3 w-3" />
      </a>
    </div>
  )
}
