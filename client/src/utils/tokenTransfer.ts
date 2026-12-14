import { Hex, encodeFunctionData, erc20Abi, erc721Abi, zeroAddress } from 'viem'

import { ERC1155ABI } from '~/constants/tokens'
import { Call, IAddress } from '~/types'
import { getAddress } from '~/utils/addresses'
import { wethAbi } from '~/utils/iweth'

export const getWethDepositBytes = (): Hex => {
  const calldata = encodeFunctionData({
    abi: wethAbi,
    functionName: 'deposit',
  })

  return calldata
}

export const getWethWithdrawalBytes = (amount: bigint): Hex => {
  const calldata = encodeFunctionData({
    abi: wethAbi,
    functionName: 'withdraw',
    args: [amount],
  })

  return calldata
}

export const getTokenTransferBytes = (
  recipient: IAddress,
  amount: bigint,
): Hex => {
  const calldata = encodeFunctionData({
    abi: erc20Abi,
    functionName: 'transfer',
    args: [recipient, amount],
  })

  return calldata
}

export const getTokenTransferCall = (
  recipient: IAddress,
  balance: {
    token: IAddress
    amount: bigint
  },
): Call => {
  if (balance.token === zeroAddress) {
    return {
      to: recipient,
      value: balance.amount,
      data: '0x' as Hex,
    }
  }

  return {
    to: balance.token,
    value: 0n,
    data: encodeFunctionData({
      abi: erc20Abi,
      functionName: 'transfer',
      args: [recipient, balance.amount],
    }),
  }
}

export const getTokenTransferCalls = (
  recipient: IAddress,
  balances: {
    token: IAddress
    amount: bigint
  }[],
): Call[] => {
  return balances.map((balance) => getTokenTransferCall(recipient, balance))
}

export const getERC721TokenTransferBytes = (
  sender: IAddress,
  recipient: IAddress,
  tokenId: bigint,
): string => {
  const calldata = encodeFunctionData({
    abi: erc721Abi,
    functionName: 'safeTransferFrom',
    args: [sender, recipient, tokenId],
  })

  return calldata
}

export const getERC1155TokenTransferBytes = (
  sender: IAddress,
  recipient: IAddress,
  tokenId: bigint,
  amount: bigint,
): string => {
  const calldata = encodeFunctionData({
    abi: ERC1155ABI,
    functionName: 'safeTransferFrom',
    args: [sender, recipient, tokenId, amount, '0x'],
  })

  return calldata
}

export const getTokenTransferApprovalBytes = (
  approveAddress: string,
  tokenData: {
    decimals?: number
    amount: bigint
  },
): Hex => {
  const calldata = encodeFunctionData({
    abi: erc20Abi,
    functionName: 'approve',
    args: [getAddress(approveAddress), tokenData.amount],
  })

  return calldata
}
