import React, { useCallback } from 'react'

import {
  ArrowTopRightOnSquareIcon,
  IdentificationIcon,
  Square2StackIcon,
  TrashIcon,
} from '@heroicons/react/20/solid'
import Image from 'next/image'
import { SubmitHandler, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { mainnet } from 'viem/chains'

import AccountType from '~/components/AccountType'
import ChainLogo from '~/components/ChainLogo'
import SplitsLink from '~/components/Link'
import List from '~/components/List'
import SplitsToggle from '~/components/SplitsToggle'
import Tooltip from '~/components/Tooltip'
import TextInput from '~/components/inputs/TextInput'
import { SplitsDialogContent } from '~/components/ui/dialog'
import { CHAIN_INFO, SupportedChainId } from '~/constants/chains'
import { useAuth } from '~/context/authContext'
import { useAppSelector } from '~/hooks/redux'
import { useDisplayName } from '~/hooks/useENS'
import {
  useRemoveAccounts,
  useWatchAccounts,
  useWatchRequest,
} from '~/hooks/useRequests'
import { useAllChainIds, useSearchAddress } from '~/hooks/utils'
import {
  selectAllWatchedAccounts,
  selectAuthUser,
  selectWatchedAccounts,
  selectWatchedAddresses,
} from '~/store/authSlice'
import {
  selectAccounts,
  selectAccountMultichain,
  selectWeb3ConnectedAddress,
  selectIsLoadingAddress,
} from '~/store/splitsSlice'
import { accountLookup } from '~/subgraph'
import { IAccount, IAddress } from '~/types'
import {
  dedupAccounts,
  getControllingContracts,
  getUpstreamContracts,
} from '~/utils/account'
import {
  getExplorerAddressLinkChainId,
  shortenAddress,
} from '~/utils/addresses'
import { copyToClipboard } from '~/utils/copyToClipboard'
import { sendTrackingData } from '~/utils/tracking'

export const AccountListItem = ({
  address,
  chainId,
  isConnected,
}: {
  address: IAddress
  chainId?: SupportedChainId
  isConnected?: boolean
}): JSX.Element => {
  const displayName = useDisplayName(address, chainId)
  return (
    <div className="flex items-center space-x-2">
      <div className="text-sm">{displayName}</div>
      {isConnected && (
        <div className="hidden md:flex">
          <Tooltip content={'Connected wallet'}>
            <IdentificationIcon className="w-4 text-green-500" />
          </Tooltip>
        </div>
      )}
    </div>
  )
}

export const AddAccountDialogContent = ({
  onClose,
}: {
  onClose: () => void
}) => {
  const {
    isProcessing: isProcessingWatchAccount,
    requestMultichain: watchAccountsRequestMultichain,
  } = useWatchRequest()

  type AddAccountForm = {
    searchText: string
  }
  const { handleSubmit, watch, control } = useForm<AddAccountForm>()
  const watchedSearchText = watch('searchText')
  const { searchAddress, isLoading } = useSearchAddress()

  const allChainIds = useAllChainIds()

  const onSubmit: SubmitHandler<AddAccountForm> = useCallback(
    async ({ searchText }) => {
      const formattedSearchText = searchText.trim()
      sendTrackingData('addAccount', { formattedSearchText })

      const { address } = await searchAddress(formattedSearchText, mainnet.id)
      if (address) {
        const accountData = await accountLookup(address, allChainIds)
        if (accountData && accountData.type !== 'User') {
          toast.error(
            `Address belongs to a ${accountData.type}, can only watch EOAs or Multisigs`,
          )
          return
        }

        await watchAccountsRequestMultichain({
          address,
          chainIds: allChainIds,
          type: 'user',
          noSuccessToast: true,
        })

        onClose()
      } else {
        toast.error('Address not found')
      }
    },
    [searchAddress, allChainIds, watchAccountsRequestMultichain, onClose],
  )

  return (
    <SplitsDialogContent
      id="addWallet"
      title="Add wallet"
      appButton={{
        text: 'Save',
        variant: 'appAction',
        onClick: handleSubmit(onSubmit),
        isDisabled: isLoading || isProcessingWatchAccount || !watchedSearchText,
      }}
    >
      <>
        <div>
          Adding wallets lets you track their balances and activity across the
          protocol. Add any external wallets you use regularly.
        </div>
        <form
          onSubmit={handleSubmit(onSubmit)}
          autoComplete={'off'}
          spellCheck={'false'}
        >
          <TextInput
            control={control}
            inputName={'searchText'}
            placeholder={'Enter ENS or address'}
          />
        </form>
      </>
    </SplitsDialogContent>
  )
}

const RemoveAccountDialogContent = ({
  address,
  onBack,
  closeDialog,
}: {
  address: IAddress
  onBack: () => void
  closeDialog: () => void
}) => {
  const { removeAccounts, isProcessing } = useRemoveAccounts()
  const onSubmit = useCallback(async () => {
    await removeAccounts(address, closeDialog)
  }, [address, closeDialog, removeAccounts])

  return (
    <SplitsDialogContent
      id="removeWallet"
      title="Remove wallet"
      onBack={onBack}
      appButton={{
        text: 'Remove',
        variant: 'danger',
        onClick: onSubmit,
        isLoading: isProcessing,
      }}
    >
      This will remove the wallet from your dashboard. Balances and activity
      events for this wallet will no longer be shown on your dashboard.
    </SplitsDialogContent>
  )
}

const AccountEarningFromDialogContent = ({
  address,
  upstreamAccounts,
  onBack,
}: {
  address: IAddress
  upstreamAccounts: IAccount[]
  onBack: () => void
}) => {
  const fullUpstreamAccounts = useAppSelector((state) =>
    selectAccounts(state, upstreamAccounts),
  )

  return (
    <SplitsDialogContent id="earningFrom" title="Earning from" onBack={onBack}>
      <>
        <div>
          These are the contracts {useDisplayName(address)} earns from. View
          more details in{' '}
          <SplitsLink underline path="/statements">
            Statements
          </SplitsLink>
          .
        </div>
        <List
          emptyListText="No contracts"
          items={fullUpstreamAccounts.map((upstreamAccount) => {
            return {
              id: upstreamAccount.address,
              content: (
                <AccountListItem
                  address={upstreamAccount.address}
                  chainId={upstreamAccount.chainId}
                />
              ),
              image: <AccountType type={upstreamAccount.type} />,
              actionIcon: (
                <Image
                  src={CHAIN_INFO[upstreamAccount.chainId].logoUrl}
                  alt={CHAIN_INFO[upstreamAccount.chainId].label}
                  width={20}
                  height={20}
                  className="rounded-full"
                />
              ),
              href: {
                path: `/accounts/${upstreamAccount.address}?chainId=${upstreamAccount.chainId}`,
                newTab: false,
              },
            }
          })}
        />
      </>
    </SplitsDialogContent>
  )
}

const AccountControllingDialogContent = ({
  address,
  controllingAccounts,
  onBack,
}: {
  address: IAddress
  controllingAccounts: IAccount[]
  onBack: () => void
}) => {
  const fullControllingAccounts = useAppSelector((state) =>
    selectAccounts(state, controllingAccounts),
  )

  return (
    <SplitsDialogContent id="controlling" title="Controlling" onBack={onBack}>
      <>
        <div>
          These are the contracts {useDisplayName(address)} controls. You can
          edit these contracts at any time.
        </div>

        <List
          emptyListText="No contracts"
          items={fullControllingAccounts.map((controllingAccount) => {
            return {
              id: controllingAccount.address,
              content: (
                <AccountListItem
                  address={controllingAccount.address}
                  chainId={controllingAccount.chainId}
                />
              ),
              image: (
                <AccountType
                  type={controllingAccount.type}
                  parentEntityType={controllingAccount.parentEntityType}
                />
              ),
              actionIcon: (
                <Image
                  src={CHAIN_INFO[controllingAccount.chainId].logoUrl}
                  alt={CHAIN_INFO[controllingAccount.chainId].label}
                  width={20}
                  height={20}
                  className="rounded-full"
                />
              ),
              href: {
                path: `/accounts/${controllingAccount.address}?chainId=${controllingAccount.chainId}`,
                newTab: false,
              },
            }
          })}
        />
      </>
    </SplitsDialogContent>
  )
}

export type AccountDialogState =
  'earningFrom' | 'controlling' | 'removeAccount' | undefined

export const AccountDialogContent = ({
  address,
  state,
  setState,
  closeDialog,
}: {
  address: IAddress
  state: AccountDialogState
  setState: (dialog: AccountDialogState) => void
  closeDialog: () => void
}) => {
  const authUser = useAppSelector(selectAuthUser)
  const { setLoginModalState } = useAuth()
  const displayName = useDisplayName(address)
  const accounts = useAppSelector((state) =>
    selectAccountMultichain(state, address),
  )
  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const isWatched = useAppSelector(selectWatchedAddresses).includes(address)
  const isLoading = useAppSelector((state) =>
    selectIsLoadingAddress(state, address),
  )

  const controllingAccounts = dedupAccounts(
    accounts.flatMap((account) =>
      getControllingContracts(account).map((address) => ({
        address,
        chainId: account.chainId,
      })),
    ),
  )
  const upstreamAccounts = dedupAccounts(
    accounts.flatMap((account) =>
      getUpstreamContracts(account).map((address) => ({
        address,
        chainId: account.chainId,
      })),
    ),
  )
  const watchedAccounts = useAppSelector(selectAllWatchedAccounts).filter(
    (account) => account.address === address,
  )
  const chainIds = watchedAccounts.map((account) => account.chainId)

  if (state === 'earningFrom') {
    return (
      <AccountEarningFromDialogContent
        upstreamAccounts={upstreamAccounts}
        address={address}
        onBack={() => setState(undefined)}
      />
    )
  }
  if (state === 'controlling') {
    return (
      <AccountControllingDialogContent
        controllingAccounts={controllingAccounts}
        address={address}
        onBack={() => setState(undefined)}
      />
    )
  }
  if (state === 'removeAccount') {
    return (
      <RemoveAccountDialogContent
        address={address}
        onBack={() => setState(undefined)}
        closeDialog={closeDialog}
      />
    )
  }

  return (
    <SplitsDialogContent id="accountDescription" title={displayName}>
      <>
        <List
          header="Contracts"
          items={[
            {
              content: 'Earning from',
              onClick: () => setState('earningFrom'),
              isProcessing: isLoading,
              meta: upstreamAccounts.length.toString(),
            },
            {
              content: 'Controlling',
              isProcessing: isLoading,
              onClick: () => setState('controlling'),
              meta: controllingAccounts.length.toString(),
            },
          ]}
        />
        <List
          items={[
            {
              content: 'Select networks',
              meta: <ChainLogo chainIds={chainIds} />,
              href: authUser && { path: '/settings#wallets', newTab: false },
              onClick: () => {
                if (!authUser) {
                  closeDialog()
                  setLoginModalState(true)
                }
              },
            },
            {
              content: 'Copy address',
              onClick: () => copyToClipboard(address, 'Address copied!'),
              meta: shortenAddress(address),
              actionIcon: <Square2StackIcon className="h-4 w-4" />,
            },
          ]}
        />
        <List
          items={[
            {
              content: <div className="text-red-500">Remove Wallet</div>,
              isDisabled: !isWatched && address === connectedAddress,
              tooltip:
                !isWatched && address === connectedAddress
                  ? 'Cannot remove connected wallet from dashboard'
                  : undefined,
              actionIcon: <TrashIcon className="h-4 w-4" />,
              onClick: () => setState('removeAccount'),
            },
          ]}
        />
      </>
    </SplitsDialogContent>
  )
}

export type AccountSettingsDialogState = 'removeAccount' | undefined

export const AccountSettingsDialogContent = ({
  address,
  state,
  setState,
  closeDialog,
}: {
  address: IAddress
  state: AccountSettingsDialogState
  setState: (dialog: AccountSettingsDialogState) => void
  closeDialog: () => void
}) => {
  const displayName = useDisplayName(address)
  const watchedAccounts = useAppSelector(selectWatchedAccounts)
  const makeRequest = useWatchAccounts(address)
  const allChainIds = useAllChainIds()

  if (state === 'removeAccount') {
    return (
      <RemoveAccountDialogContent
        address={address}
        onBack={() => setState(undefined)}
        closeDialog={closeDialog}
      />
    )
  }

  return (
    <SplitsDialogContent id="accountSettings" title={displayName}>
      <>
        <List
          header="Networks to monitor"
          items={allChainIds.map((chainId) => ({
            image: <ChainLogo chainId={chainId} />,
            content: (
              <div className="flex items-center space-x-2">
                <div>{CHAIN_INFO[chainId].label}</div>
                <SplitsLink
                  path={getExplorerAddressLinkChainId(address, chainId)}
                  newTab={true}
                >
                  <ArrowTopRightOnSquareIcon className="h-4 w-4 text-gray-400 hover:text-gray-500 dark:text-gray-600" />
                </SplitsLink>
              </div>
            ),
            className: 'cursor-auto',
            actionIcon: (
              <SplitsToggle
                isEnabled={
                  watchedAccounts[chainId]
                    ? !!watchedAccounts[chainId][address]
                    : false
                }
                setValue={() => makeRequest(chainId, true)}
              />
            ),
          }))}
        />
        <List
          header="Actions"
          items={[
            {
              content: 'Copy address',
              onClick: () => copyToClipboard(address, 'Address copied!'),
              meta: shortenAddress(address),
              actionIcon: <Square2StackIcon className="h-4 w-4" />,
            },
            {
              content: <div className="text-red-500">Remove Wallet</div>,
              actionIcon: <TrashIcon className="h-4 w-4" />,
              onClick: () => setState('removeAccount'),
            },
          ]}
        />
      </>
    </SplitsDialogContent>
  )
}
