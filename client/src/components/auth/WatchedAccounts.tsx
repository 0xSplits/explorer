import React, { useMemo, useState } from 'react'

import { Dictionary, sortBy } from 'lodash'

import ConfirmationModal from '~/components/ConfirmationModal'
import List from '~/components/List'
import { ChildSegment } from '~/components/Segment'
import { SelectableListItem } from '~/components/SelectableList'
import SplitsAvatar from '~/components/SplitsAvatar'
import {
  AccountDialogContent,
  AccountDialogState,
  AccountListItem,
  AddAccountDialogContent,
} from '~/components/auth/AccountDialog'
import WithdrawBalancesDialog from '~/components/auth/WithdrawBalancesDialog'
import { MIN_TOKEN_BALANCE } from '~/constants/splits'
import { useAuth } from '~/context/authContext'
import { useAppSelector } from '~/hooks/redux'
import { useDisplayName, useDisplayNames } from '~/hooks/useENS'
import useParseTokens from '~/hooks/useParseTokens'
import { useRemoveAccounts } from '~/hooks/useRequests'
import { useUpstreamBalances, useWatchedAddresses } from '~/hooks/utils'
import { selectAuthUser } from '~/store/authSlice'
import { selectWeb3ConnectedAddress } from '~/store/splitsSlice'
import {
  BalanceType,
  DistributeDirection,
  IAccount,
  IAccountType,
  IAddress,
  IUser,
  UserBalance,
} from '~/types'
import { checkForBalance } from '~/utils/account'
import { displayCurrency, displayPercentage } from '~/utils/display'
import { cn } from '~/utils/tailwind-utils'
import { getUpstreamAccounts } from '~/utils/users'

const WatchedAccountsList = (): JSX.Element => {
  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const { setLoginModalState } = useAuth()
  const authUser = useAppSelector(selectAuthUser)

  const wallets = useWatchedAddresses({
    includeConnectedWallet: true,
  })

  const [selectedWallet, setSelectedWallet] = useState<IAddress>()
  const [dialogState, setDialogState] = useState<AccountDialogState>()
  const [newWalletOpen, setNewWalletOpen] = useState<boolean>(false)

  return (
    <List
      emptyListText="No wallets"
      items={[
        ...wallets.map((wallet) => {
          return {
            id: wallet,
            content: (
              <AccountListItem
                isConnected={wallet === connectedAddress}
                address={wallet}
              />
            ),
            image: (
              <SplitsAvatar
                size={20}
                address={wallet}
                className="flex-shrink-0"
              />
            ),
            onClick: () => setSelectedWallet(wallet),
            dialog: {
              content: (
                <AccountDialogContent
                  state={dialogState}
                  setState={setDialogState}
                  address={wallet}
                  closeDialog={() => setSelectedWallet(undefined)}
                />
              ),
              open: selectedWallet === wallet,
              onOpenChange: (open: boolean) => {
                setSelectedWallet(open ? wallet : undefined)
                setDialogState(undefined)
              },
            },
          }
        }),
        {
          content: 'Add wallet',
          dialog: authUser
            ? {
                content: (
                  <AddAccountDialogContent
                    onClose={() => setNewWalletOpen(false)}
                  />
                ),
                open: newWalletOpen,
                onOpenChange: setNewWalletOpen,
              }
            : undefined,
          onClick: () => {
            if (authUser) {
              setNewWalletOpen(true)
            } else {
              setLoginModalState(true)
            }
          },
          isCTA: true,
        },
      ]}
    />
  )
}

const WatchedAccounts = ({
  isLoading,
}: {
  isLoading: boolean
}): JSX.Element => {
  const watchedAddresses = useWatchedAddresses({
    includeConnectedWallet: true,
  })

  return (
    <div
      className={cn(
        'flex flex-col space-y-4 rounded-xl border border-gray-100 bg-white p-6 shadow-md shadow-gray-400/5 md:sticky md:top-8 dark:border-gray-900 dark:bg-black',
      )}
    >
      {watchedAddresses.length > 0 ? (
        <WithdrawBalancesDialog isLoading={isLoading} />
      ) : (
        <>
          <div className="font-medium">Track your wallets</div>
          <div className="text-sm leading-relaxed text-gray-500 dark:text-gray-400">
            Adding external wallets to your dashboard lets you see all their
            balances and activity on the protocol across all the networks you
            use.
          </div>
        </>
      )}
      <WatchedAccountsList />
    </div>
  )
}

// todo: consolidate withdraw logic across this and WithdrawBalanceDialog
export const WithdrawBalancesAccount = ({
  title,
  titleButton,
  tooltip,
  className,
  account,
  selectedBalances,
  selectedWarehouseBalances,
  onSelectBalance,
  selectedUpstreamAccountBalances,
  selectedUpstreamAccountBalancesV2Pull,
  selectedUpstreamAccountBalancesV2Push,
  onSelectUpstreamAccountBalance,
  isActionProcessing,
  sortByUsd = true,
}: {
  title?: string
  titleButton?: JSX.Element
  tooltip?: string | JSX.Element
  className?: string
  account: IAccountType
  selectedBalances: { [token: string]: boolean }
  selectedWarehouseBalances: { [token: string]: boolean }
  onSelectBalance: (address: string, token: string, type: BalanceType) => void
  selectedUpstreamAccountBalances: {
    [address: string]: { tokens: { [token: string]: boolean } }
  }
  selectedUpstreamAccountBalancesV2Pull: {
    [address: string]: { tokens: { [token: string]: boolean } }
  }
  selectedUpstreamAccountBalancesV2Push: {
    [address: string]: { tokens: { [token: string]: boolean } }
  }
  onSelectUpstreamAccountBalance: (
    type: string,
    upstreamAddress: string,
    token: string,
    direction: DistributeDirection,
  ) => void
  isActionProcessing: boolean
  sortByUsd?: boolean
}): JSX.Element => {
  const user = account as IUser
  const displayName = useDisplayName(account.address, account.chainId)
  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)

  const { userBalances, totalValue } = useUpstreamBalances({ users: [user] })
  const upstreamBalances = userBalances[0].accountBalances.filter(
    ({ balance }) => checkForBalance(balance),
  )

  const upstreamAccounts = getUpstreamAccounts(user)
  const upstreamAccountDisplayNames = useDisplayNames(upstreamAccounts)
  const upstreamAccountDisplayNamesDict = upstreamAccounts.reduce(
    (acc, { address }, index) => {
      return { ...acc, [address]: upstreamAccountDisplayNames[index] }
    },
    {} as Dictionary<string>,
  )

  const { parseTokensToCurrency, parseTokenToCurrency } = useParseTokens()
  const totalBalances =
    parseTokensToCurrency(user.splitmainBalances, account.chainId) +
    totalValue +
    parseTokensToCurrency(account.warehouseBalances, account.chainId)

  const balances = useMemo(() => {
    const balances: UserBalance = {}
    Object.keys(user.splitmainBalances)
      .filter((token) => user.splitmainBalances[token] > MIN_TOKEN_BALANCE)
      .reduce((acc: UserBalance, token): UserBalance => {
        acc[token] = {
          token,
          amount: user.splitmainBalances[token],
          type: BalanceType.Main,
        }
        return acc
      }, balances)

    Object.keys(account.warehouseBalances)
      .filter((token) => account.warehouseBalances[token] > MIN_TOKEN_BALANCE)
      .reduce((acc: UserBalance, token): UserBalance => {
        if (token in acc) {
          acc[token].amount += account.warehouseBalances[token]
          acc[token].type = BalanceType.Both
        } else {
          acc[token] = {
            token,
            amount: account.warehouseBalances[token],
            type: BalanceType.Warehouse,
          }
        }
        return acc
      }, balances)

    return Object.values(balances)
  }, [user.splitmainBalances, account.warehouseBalances])

  const flatUpstreamBalances = upstreamBalances.flatMap(
    ({
      balance: upstreamBalance,
      address,
      percentEarning,
      type,
      direction,
      owner,
      paused,
    }) => {
      return Object.entries(upstreamBalance)
        .filter(([, amount]) => amount > MIN_TOKEN_BALANCE)
        .map(([token, amount]) => {
          return {
            amount,
            token,
            percentEarning,
            type,
            address,
            direction,
            paused: owner !== connectedAddress && paused,
            isUpstream: true,
          }
        })
    },
  )

  const allUnsortedBalances = [...balances, ...flatUpstreamBalances]
  const allBalances = sortByUsd
    ? sortBy(allUnsortedBalances, ({ token, amount }) => {
        return -parseTokenToCurrency(token, amount, account.chainId)
      })
    : allUnsortedBalances

  return (
    <ChildSegment
      title={title ?? displayName}
      tooltip={tooltip}
      count={displayCurrency(totalBalances)}
      titleButton={titleButton}
      body={
        <div className={className}>
          {checkForBalance(user.splitmainBalances) ||
          checkForBalance(account.warehouseBalances) ||
          upstreamBalances.length > 0 ? (
            <>
              {allBalances.map((balance, index) => {
                if ('isUpstream' in balance) {
                  const {
                    token,
                    amount,
                    percentEarning,
                    type,
                    address,
                    direction,
                    paused,
                  } = balance

                  return (
                    <SelectableListItem
                      key={`selectable-list-item-${address}-${token}-${index}`}
                      id={index.toString()}
                      subtext={`${upstreamAccountDisplayNamesDict[address]} (${
                        percentEarning &&
                        displayPercentage(percentEarning, 1, 1)
                      })`}
                      token={token}
                      amount={amount}
                      isDisabled={paused}
                      tooltip={paused ? 'Upstream Split is paused' : undefined}
                      isActionable
                      isRequestProcessing={isActionProcessing}
                      isSelected={
                        selectedUpstreamAccountBalances[address]?.tokens[
                          token
                        ] ||
                        selectedUpstreamAccountBalancesV2Push[address]?.tokens[
                          token
                        ] ||
                        selectedUpstreamAccountBalancesV2Pull[address]?.tokens[
                          token
                        ]
                      }
                      onSelect={() =>
                        onSelectUpstreamAccountBalance(
                          type,
                          address,
                          token,
                          direction,
                        )
                      }
                      chainId={account.chainId}
                    />
                  )
                } else {
                  const upstreamSelected = Object.values(
                    selectedUpstreamAccountBalances,
                  )
                    .concat(
                      Object.values(selectedUpstreamAccountBalancesV2Pull),
                    )
                    .some((b) => b.tokens[balance.token])

                  const isSelected =
                    selectedBalances[balance.token] ||
                    selectedWarehouseBalances[balance.token] ||
                    upstreamSelected

                  return (
                    <SelectableListItem
                      key={`selectable-list-item-${index}`}
                      id={index.toString()}
                      token={balance.token}
                      isDisabled={upstreamSelected}
                      tooltip={
                        upstreamSelected ? 'Pending balance selected' : ''
                      }
                      amount={balance.amount}
                      isActionable
                      isRequestProcessing={isActionProcessing}
                      isSelected={isSelected}
                      onSelect={() =>
                        onSelectBalance(
                          user.address,
                          balance.token,
                          balance.type as BalanceType,
                        )
                      }
                      chainId={account.chainId}
                    />
                  )
                }
              })}
            </>
          ) : (
            <p className="my-3 rounded-sm bg-black/5 px-3 py-2.5 text-xs font-normal dark:bg-white/5">
              No balances to withdraw.
            </p>
          )}
        </div>
      }
    />
  )
}

export const RemoveAccountModal = ({
  account,
  onClose,
}: {
  account: IAccount
  onClose: () => void
}) => {
  const { removeAccounts } = useRemoveAccounts()
  return (
    <ConfirmationModal
      onCancel={onClose}
      onConfirm={async () => {
        await removeAccounts(account.address)
        onClose()
      }}
      type="danger"
      title={`Remove ${useDisplayName(
        account.address,
        account.chainId,
      )} from your dashboard`}
      text={`Removing this wallet means it will no longer count towards your total
          earnings and current balance, and any contracts it's part of will
          no longer show up on your dashboard.`}
      confirmButtonText={'Remove'}
      location={'removeAccountModal'}
    />
  )
}

export default WatchedAccounts
