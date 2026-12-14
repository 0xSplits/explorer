import React from 'react'

import { useLocalStorage } from 'react-use'

import AccountEventsFeed, {
  EventTime,
  getEventDescription,
} from '~/components/AccountEventsFeed'
import {
  ACCOUNT_TYPE_FILTERS,
  AccountEventsFilter,
  AccountEventsFilterDialog,
  AccountEventsFilterPill,
  AccountTypeFilter,
  ChainFilter,
  getChainFilter,
} from '~/components/AccountEventsFilter'
import AccountType from '~/components/AccountType'
import AddressLink from '~/components/AddressLink'
import Card from '~/components/Card'
import ChainLogo from '~/components/ChainLogo'
import { useAllChainIds } from '~/hooks/utils'
import { IAccountEvent, IAccountType } from '~/types'
import { customStringify } from '~/utils'

const RecentActivity = (): JSX.Element => {
  const allChainIds = useAllChainIds()
  const chainFilters = allChainIds.map(getChainFilter)

  const [localStorageFilters, setLocalStorageFilters] = useLocalStorage<
    AccountEventsFilter['id'][]
  >('splits.explore.filters', [])

  const allFilters = [...chainFilters, ...ACCOUNT_TYPE_FILTERS]

  const selectedFilters = allFilters.filter((f) =>
    localStorageFilters?.includes(f.id),
  )

  return (
    <Card>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-2xl font-medium md:text-3xl">
            Recent activity
          </div>
          <div className="hidden items-center md:flex">
            <AccountEventsFilterDialog
              allFilters={allFilters}
              selectedFilters={selectedFilters.map((f) => f.id)}
              setSelectedFilters={setLocalStorageFilters}
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {selectedFilters.map((filter, index) => (
            <AccountEventsFilterPill
              key={index}
              filter={filter}
              removeFilter={(filterId) => {
                setLocalStorageFilters(
                  localStorageFilters?.filter((f) => f !== filterId) || [],
                )
              }}
            />
          ))}
        </div>
      </div>
      <RecentActivityFeed
        allFilters={allFilters}
        selectedFilters={selectedFilters}
      />
    </Card>
  )
}

const RecentActivityFeed = ({
  allFilters,
  selectedFilters,
}: {
  allFilters: AccountEventsFilter[]
  selectedFilters: AccountEventsFilter[]
}): JSX.Element => {
  const accountTypeFilters = allFilters.filter(
    (f): f is AccountTypeFilter => f.type === 'accountType',
  )
  const selectedAccountTypeFilters = selectedFilters.filter(
    (f): f is AccountTypeFilter => f.type === 'accountType',
  )

  const chainFilters = allFilters.filter(
    (f): f is ChainFilter => f.type === 'chain',
  )
  const selectedChainFilters = selectedFilters.filter(
    (f): f is ChainFilter => f.type === 'chain',
  )

  const accountEventFilters = {
    chainIdFilters: (selectedChainFilters.length === 0
      ? chainFilters
      : selectedChainFilters
    ).map((f) => f.chainId),
    accountTypeFilters: (selectedAccountTypeFilters.length === 0
      ? accountTypeFilters
      : selectedAccountTypeFilters
    ).map((f) => f.accountType),
  }

  return (
    <AccountEventsFeed
      filters={accountEventFilters}
      renderEvent={(event) => <FeedItem event={event} />}
      key={customStringify(accountEventFilters)}
    />
  )
}

const FeedItem = ({ event }: { event: IAccountEvent }) => {
  return (
    <div className="flex space-x-4 py-3 text-sm">
      <AccountType type={getEventContractType(event)} size={24} />
      <div className="min-w-0 flex-grow space-y-2 overflow-hidden">
        <div className="inline-block space-x-1">
          <div className="inline items-baseline space-x-1">
            <AddressLink address={event.account} chainId={event.chainId} />
          </div>
          <div className="inline space-x-1">{getEventDescription(event)}</div>
        </div>
        <div className="flex items-center space-x-2 text-gray-500 dark:text-gray-400">
          <ChainLogo
            chainId={event.chainId}
            size="sm"
            withLabel
            textColor="gray"
          />
          <div>•</div>
          <EventTime event={event} />
        </div>
      </div>
    </div>
  )
}

const ACCOUNT_TYPE_TO_EVENT_TYPES: Record<
  IAccountType['type'],
  IAccountEvent['type'][]
> = {
  user: [
    'WithdrawalEvent',
    'WarehouseWithdrawEvent',
    'ReceiveDistributionEvent',
    'DistributeDistributionEvent',
    'FromUserControlTransferEvent',
    'ToUserControlTransferEvent',
    'RecipientAddedEvent',
    'RecipientRemovedEvent',
    'WaterfallRecipientAddedEvent',
    'ReceiveWaterfallFundsEvent',
    'ReceiveNonWaterfallFundsEvent',
    'SwapperBeneficiaryAddedEvent',
    'SwapperBeneficiaryRemovedEvent',
    'ReceiveSwappedFundsEvent',
    'ReceivePassThroughFundsEvent',
    'ReceiveOwnerSwappedDiversifierFundsEvent',
    'ReceiveVestedFundsEvent',
    'LiquidSplitNFTAddedEvent',
    'LiquidSplitNFTRemovedEvent',
  ],
  split: [
    'ControlTransferEvent',
    'CreateSplitEvent',
    'UpdateSplitEvent',
    'DistributionEvent',
  ],
  splitV2: [
    'CreateSplitEvent',
    'UpdateSplitEvent',
    'DistributionEvent',
    'ControlTransferEvent',
  ],
  splitV2o1: [
    'CreateSplitEvent',
    'UpdateSplitEvent',
    'DistributionEvent',
    'ControlTransferEvent',
  ],
  splitV2o2: [
    'CreateSplitEvent',
    'UpdateSplitEvent',
    'DistributionEvent',
    'ControlTransferEvent',
  ],
  vesting: [
    'CreateVestingModuleEvent',
    'CreateVestingStreamEvent',
    'ReleaseVestingFundsEvent',
  ],
  waterfall: [
    'CreateWaterfallModuleEvent',
    'WaterfallFundsEvent',
    'RecoverNonWaterfallFundsEvent',
  ],
  liquidSplit: ['CreateLiquidSplitEvent', 'LiquidSplitNFTTransferEvent'],
  swapper: [
    'CreateSwapperEvent',
    'UpdateSwapperBeneficiaryEvent',
    'UpdateSwapperTokenEvent',
    'SwapFundsEvent',
  ],
  passThroughWallet: [
    'CreatePassThroughWalletEvent',
    'UpdatePassThroughAccountEvent',
    'PassThroughFundsEvent',
    'OwnerSwapDiversifierFundsEvent',
  ],
}

const getEventContractType = (
  event: IAccountEvent,
): IAccountType['type'] | undefined => {
  return Object.keys(ACCOUNT_TYPE_TO_EVENT_TYPES).find((type) =>
    ACCOUNT_TYPE_TO_EVENT_TYPES[type as IAccountType['type']].includes(
      event.type,
    ),
  ) as IAccountType['type']
}

export default RecentActivity
