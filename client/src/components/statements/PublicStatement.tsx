import React, { useState } from 'react'

import {
  ChevronDownIcon,
  ChevronRightIcon,
  InformationCircleIcon,
  PencilIcon,
} from '@heroicons/react/20/solid'
import { ArrowPathIcon } from '@heroicons/react/24/outline'
import { groupBy, mapValues } from 'lodash'
import moment from 'moment'
import { CSVLink } from 'react-csv'

import ChainLogo from '~/components/ChainLogo'
import Link from '~/components/Link'
import Pill from '~/components/Pill'
import SplitsAvatar from '~/components/SplitsAvatar'
import Token from '~/components/Token'
import Tooltip from '~/components/Tooltip'
import {
  DeleteStatementModal,
  RenameStatementModal,
} from '~/components/statements/StatementEdit'
import Button from '~/components/ui/button'
import { SupportedChainId } from '~/constants/chains'
import {
  IAddress,
  IPublicStatement,
  IPublicStatementModule,
  IPublicStatementWallet,
} from '~/types'
import { shortenAddress } from '~/utils/addresses'
import { displayCurrency } from '~/utils/display'

export const PublicStatement = ({
  statement,
  statementName,
  isEditing = false,
  isLoading,
}: {
  statement: IPublicStatement | undefined
  statementName?: string
  isEditing?: boolean
  isLoading: boolean
}): JSX.Element => {
  return (
    <div className="flex flex-col space-y-8">
      {isLoading ? (
        <div className="h-7 w-24 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
      ) : (
        statement && (
          <PublicStatementHeader
            statement={statement}
            statementName={statementName}
            isEditing={isEditing}
          />
        )
      )}
      <PublicStatementBody statement={statement} isLoading={isLoading} />
    </div>
  )
}

const PublicStatementDownloadCSV = ({
  statement,
}: {
  statement: IPublicStatement
}): JSX.Element => {
  const csvHeaders = [
    'wallet',
    'module_label',
    'module_type',
    'module_address',
    'module_chain',
    'date',
    'token',
    'total',
    'share',
    'earned',
    'price',
    'usd_amount',
  ]
  const csvBody = statement.wallets.map((wallet) => {
    return wallet.modules.map((module) => {
      return module.events.map((event) => {
        return {
          wallet: wallet.address,
          module_name: module.name,
          module_type: module.type,
          module_address: module.address,
          module_chain: module.chain,
          date: moment(event.date).format('YYYY-MM-DD'),
          token: event.tokenData.address,
          total: event.total,
          share: event.share,
          earned: event.earned,
          price: event.price,
          amount: event.amount,
        }
      })
    })
  })
  const csvData = [
    csvHeaders,
    ...csvBody.flat(2).map((event) => Object.values(event)),
  ]
  return (
    <CSVLink
      data={csvData}
      filename={`0xSplits--statement--${statement.name}.csv`}
      target={'_blank'}
      className="flex items-center justify-center whitespace-nowrap"
    >
      <Button
        asChild
        variant="secondary"
        size="xs"
        eventName="clickedDownloadStatementCSV"
        eventProperties={{ statementId: statement.id }}
      >
        Download CSV
      </Button>
    </CSVLink>
  )
}

const PublicStatementHeader = ({
  statement,
  statementName,
  isEditing = false,
}: {
  statement: IPublicStatement | undefined
  statementName?: string
  isEditing?: boolean
}): JSX.Element => {
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isRenameModalOpen, setIsRenameModalOpen] = useState(false)

  return (
    <div className="items-start justify-between md:flex">
      <div>
        <div className="inline text-base md:text-lg">
          {statementName ?? statement?.name}
        </div>
        {isEditing && (
          <div className="ml-1.5 inline-block">
            <Tooltip content={'Rename statement'}>
              <Button
                circle
                size="xs"
                variant="tertiary"
                onClick={() => setIsRenameModalOpen(true)}
              >
                <PencilIcon />
              </Button>
            </Tooltip>
          </div>
        )}
      </div>
      <div className="hidden items-center space-x-2 md:flex">
        {isEditing && (
          <Button
            size="xs"
            variant="secondary"
            eventName="clickedDeleteStatementHeader"
            eventProperties={{
              statementId: statement?.id,
              orgId: statement?.orgId,
            }}
            onClick={() => setIsDeleteModalOpen(true)}
          >
            Delete
          </Button>
        )}
        {statement && <PublicStatementDownloadCSV statement={statement} />}
        {isEditing && statement && (
          <Link path={`/statements/${statement.id}/share`} newTab>
            <Button size="xs" variant="secondary" asChild>
              Get shareable link
            </Button>
          </Link>
        )}
      </div>
      {isDeleteModalOpen && statement && (
        <DeleteStatementModal
          statement={statement}
          setIsModalOpen={setIsDeleteModalOpen}
        />
      )}
      {isRenameModalOpen && statement && (
        <RenameStatementModal
          statement={statement}
          setIsModalOpen={setIsRenameModalOpen}
        />
      )}
    </div>
  )
}

const PublicStatementBody = ({
  statement,
  isLoading,
}: {
  statement: IPublicStatement | undefined
  isLoading: boolean
}): JSX.Element => {
  if (!isLoading && !statement) {
    return (
      <div className="mx-auto max-w-lg rounded border bg-gray-50 p-4 text-center dark:border-gray-700 dark:bg-gray-700/20">
        Unable to load statement. Please try again in a few minutes, or contact
        support@splits.org
      </div>
    )
  }
  return (
    <div className="w-full text-sm">
      {isLoading ? (
        <div className="space-y-8">
          <PublicStatementBodyHeaderSkeletonLoader />
          <PublicStatementBodyTableSkeletonLoader />
        </div>
      ) : (
        statement && (
          <div className="space-y-8">
            <PublicStatementBodyHeader statement={statement} />
            <PublicStatementBodyTable statement={statement} />
          </div>
        )
      )}
    </div>
  )
}

const PublicStatementWallet = ({
  chainId,
  wallet,
}: {
  chainId: number
  wallet: IPublicStatementWallet
}): JSX.Element => {
  return (
    <Link path={`/accounts/${wallet.address}`} newTab chainId={chainId}>
      <div className="flex cursor-pointer items-center space-x-2 decoration-gray-500 hover:underline">
        <SplitsAvatar
          className="flex-shrink-0"
          address={wallet.address}
          size={16}
        />
        <div>{wallet.label || shortenAddress(wallet.address)}</div>
      </div>
    </Link>
  )
}

const getTokensEarned = (
  statement: IPublicStatement,
): { token: string; symbol: string; logoUri: string; amount: number }[] => {
  const tokensEarned = statement.wallets
    .flatMap((wallet) => wallet.modules)
    .flatMap((module) => module.events)
    .reduce(
      (acc, event) => {
        const token = event.tokenData.address
        const amount = event.earned
        if (!acc[token]) {
          acc[token] = {
            symbol: event.tokenData.symbol,
            logoUri: event.tokenData.logoUri,
            amount: 0,
          }
        }
        acc[token].amount += amount
        return acc
      },
      {} as Record<
        string,
        {
          symbol: string
          logoUri: string
          amount: number
        }
      >,
    )
  return Object.entries(tokensEarned).map(
    ([token, { symbol, logoUri, amount }]) => ({
      token,
      symbol,
      logoUri,
      amount,
    }),
  )
}

const PublicStatementBodyHeader = ({
  statement,
}: {
  statement: IPublicStatement
}): JSX.Element => {
  const earnedTokens = getTokensEarned(statement)
  return (
    <div className="w-full space-y-8">
      <div className="space-y-2">
        <div className="text-xl font-medium md:text-2xl">
          {displayCurrency(statement.totalEarned)} earned
        </div>
        {earnedTokens.length > 0 && (
          <div className="mt-1 flex w-full flex-wrap gap-x-2 gap-y-1">
            {earnedTokens.map(({ token, symbol, logoUri, amount }, index) => (
              <div key={index} className="flex items-center space-x-1 py-0.5">
                <Pill size="sm">
                  <div className="flex items-center space-x-1 py-0.5 text-sm">
                    <Token
                      tokenMetadata={{
                        symbol,
                        logoUri,
                        address: token as IAddress,
                      }}
                      normalizedAmount={amount}
                    />
                  </div>
                </Pill>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="grid max-w-md grid-cols-4 gap-3 text-xs md:text-sm">
        <div>Period</div>
        <div className="col-span-3 flex items-center space-x-1">
          <div className="text-gray-500 dark:text-gray-400">
            {moment(statement.from).utc().format('MMM DD, YYYY')} to{' '}
            {moment(statement.to).utc().format('MMM DD, YYYY')}
          </div>
          {moment(statement.to) > moment() && (
            <Tooltip
              content={'This statement will update as new transactions occur'}
            >
              <div className="ml-0.5">
                <ArrowPathIcon className="w-3.5 opacity-40" />
              </div>
            </Tooltip>
          )}
        </div>
        <div>Network{statement.chains?.length > 1 && 's'}</div>
        <div className="col-span-3 text-gray-500 dark:text-gray-400">
          {statement.chains ? (
            <ChainLogo
              expandable
              chainIds={statement.chains as SupportedChainId[]}
              size="sm"
            />
          ) : (
            <ChainLogo
              chainId={parseInt(statement.chain) as SupportedChainId}
              size="sm"
            />
          )}
        </div>
        <div>Wallet</div>
        <div className="col-span-3 text-gray-500 dark:text-gray-400">
          {statement.wallets.map((wallet, index) => (
            <PublicStatementWallet
              key={index}
              wallet={wallet}
              chainId={
                statement.chains
                  ? statement.chains[0]
                  : parseInt(statement.chain)
              }
            />
          ))}
        </div>
      </div>
    </div>
  )
}

const PublicStatementBodyHeaderSkeletonLoader = (): JSX.Element => {
  return (
    <div className="flex justify-between">
      <div className="grid max-w-lg grid-cols-4 gap-y-4 text-sm">
        <div>Period</div>
        <div className="col-span-3">
          <div className="flex space-x-4 text-gray-500 dark:text-gray-400">
            <div className="h-4 w-24 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
            <div className="h-4 w-24 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
          </div>
        </div>
        <div>Network</div>
        <div className="col-span-3 flex items-center space-x-2">
          <div className="h-5 w-5 flex-shrink-0 animate-pulse rounded-full bg-gray-200 dark:bg-gray-700" />
          <div className="h-4 w-16 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
        </div>
        <div>Wallet</div>
        <div className="col-span-3">
          <div className="h-4 w-24 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
        </div>
      </div>
      <div className="flex flex-col space-y-2">
        <div className="text-gray-500 dark:text-gray-400">Total earned</div>
        <div className="h-6 w-20 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
      </div>
    </div>
  )
}

const PublicStatementBodyTableHeader = ({
  isAllCollapsed,
  setAllCollapsed,
}: {
  isAllCollapsed: boolean
  setAllCollapsed: (isCollapsed: boolean) => void
}): JSX.Element => {
  return (
    <thead>
      <tr className="sticky top-0 z-10 items-center border-b border-gray-300 bg-[#f9f9f9] dark:border-white/10 dark:bg-[#111111]">
        <th className="w-32 p-2 text-left font-normal">
          <div className="flex items-center space-x-2">
            {isAllCollapsed ? (
              <ChevronRightIcon
                className="w-4 text-gray-500 hover:cursor-pointer dark:text-gray-400"
                onClick={() => setAllCollapsed(!isAllCollapsed)}
              />
            ) : (
              <ChevronDownIcon
                className="w-4 text-gray-500 hover:cursor-pointer dark:text-gray-400"
                onClick={() => setAllCollapsed(!isAllCollapsed)}
              />
            )}
            <div>Date</div>
          </div>
        </th>
        <th className="p-2 text-left font-normal">Distributed</th>
        <th className="p-2 text-right font-normal">Share</th>
        <th className="p-2 text-left font-normal">Earned</th>
        <th className="p-2 text-right font-normal">Price</th>
        <th className="p-2 text-right font-normal">Received</th>
      </tr>
    </thead>
  )
}

const PublicStatementBodyTableModule = ({
  module,
  isCollapsed,
  setIsCollapsed,
}: {
  module: IPublicStatementModule
  isCollapsed: boolean
  setIsCollapsed: (isCollapsed: boolean) => void
}): JSX.Element => {
  const chainId = module.chain as SupportedChainId

  return (
    <React.Fragment>
      <tr>
        <td colSpan={6} className="bg-gray-50 p-2 dark:bg-white/[3%]">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              {isCollapsed ? (
                <ChevronRightIcon
                  className="w-4 text-gray-500 hover:cursor-pointer dark:text-gray-400"
                  onClick={() => setIsCollapsed(!isCollapsed)}
                />
              ) : (
                <ChevronDownIcon
                  className="w-4 text-gray-500 hover:cursor-pointer dark:text-gray-400"
                  onClick={() => setIsCollapsed(!isCollapsed)}
                />
              )}
              <Link
                path={`/accounts/${module.address}`}
                newTab
                chainId={chainId}
              >
                <div className="font-medium hover:underline">{module.name}</div>
              </Link>
              <ChainLogo size="sm" withLabel chainId={chainId} />
            </div>
            <div>
              {isCollapsed && `Total: ${displayCurrency(module.totalAmount)}`}
            </div>
          </div>
        </td>
      </tr>
      {!isCollapsed &&
        module.events
          .sort((a, b) => moment(a.date).diff(moment(b.date))) // Sort by date ascending
          .map((event, index) => {
            return (
              <tr key={index} className="group align-top">
                <td className="truncate p-2">
                  {moment(event.date).format('MMM D')}
                </td>
                <td className="p-2">
                  <div className="flex items-center space-x-1 truncate">
                    <Token
                      normalizedAmount={event.total}
                      tokenMetadata={event.tokenData}
                    />
                  </div>
                </td>
                <td className="p-2 text-right">{event.share.toFixed(2)}%</td>
                <td className="p-2">
                  <div className="flex items-center space-x-1 truncate">
                    <Token
                      normalizedAmount={event.earned}
                      tokenMetadata={event.tokenData}
                    />
                  </div>
                </td>
                <td className="flex justify-end p-2">
                  <div className="flex items-center space-x-1">
                    {event.price === 0 && (
                      <Tooltip content={'Asset price unavailable'}>
                        <InformationCircleIcon className="mr-0.5 h-3 w-3 opacity-30" />
                      </Tooltip>
                    )}
                    <div>{displayCurrency(event.price)}</div>
                  </div>
                </td>
                <td className="p-2 text-right">
                  {displayCurrency(event.amount)}
                </td>
              </tr>
            )
          })}
      <tr>
        <td
          className={`border-gray-300 p-2 pb-8 text-right dark:border-white/10 ${
            !isCollapsed && 'border-t'
          }`}
          colSpan={6}
        >
          {!isCollapsed && `Total: ${displayCurrency(module.totalAmount)}`}
        </td>
      </tr>
    </React.Fragment>
  )
}

// TODO: Consolidate with ContractsTable / TransactionsTable
const PublicStatementBodyTable = ({
  statement,
}: {
  statement: IPublicStatement
}): JSX.Element => {
  // Mapping from wallet address to array of booleans indicating whether the corresponding module is collapsed
  const [isCollapsed, setIsCollapsed] = useState(
    mapValues(groupBy(statement.wallets, 'address'), (wallets) =>
      wallets.flatMap((wallet) => wallet.modules.map(() => false)),
    ),
  )

  const isAllCollapsed = Object.values(isCollapsed).every((modules) =>
    modules.every((module) => module),
  )
  const setAllCollapsed = (collapsed: boolean) => {
    setIsCollapsed((isCollapsedState) => {
      return mapValues(isCollapsedState, (modules) =>
        modules.map(() => collapsed),
      )
    })
  }

  return (
    <table className="w-full table-auto text-xs">
      <PublicStatementBodyTableHeader
        isAllCollapsed={isAllCollapsed}
        setAllCollapsed={setAllCollapsed}
      />
      <tbody>
        {statement.wallets.map((wallet, walletIndex) => {
          return (
            <React.Fragment key={walletIndex}>
              {wallet.modules
                .sort((a, b) => b.totalAmount - a.totalAmount) // Sort by total amount descending
                .map((module, moduleIndex) => {
                  return (
                    <PublicStatementBodyTableModule
                      key={moduleIndex}
                      module={module}
                      isCollapsed={isCollapsed[wallet.address][moduleIndex]}
                      setIsCollapsed={(isCollapsed) => {
                        setIsCollapsed((isCollapsedState) => ({
                          ...isCollapsedState,
                          [wallet.address]: isCollapsedState[
                            wallet.address
                          ].map((x, index) =>
                            index === moduleIndex ? isCollapsed : x,
                          ),
                        }))
                      }}
                    />
                  )
                })}
            </React.Fragment>
          )
        })}
        <tr>
          <td className="px-2 text-right text-sm font-medium" colSpan={6}>
            Total received: {displayCurrency(statement.totalEarned)}
          </td>
        </tr>
      </tbody>
    </table>
  )
}

const PublicStatementBodyTableSkeletonLoader = (): JSX.Element => {
  const wallets = [[4, 1], [2]]
  return (
    <div>
      <table className="w-full table-auto text-xs">
        <PublicStatementBodyTableHeader
          isAllCollapsed={false}
          setAllCollapsed={() => {}}
        />
        <tbody>
          {wallets.map((wallet, index) => {
            return (
              <React.Fragment key={index}>
                {wallet.map((module, index) => {
                  return (
                    <React.Fragment key={index}>
                      <tr>
                        <td
                          key={index}
                          colSpan={6}
                          className="bg-gray-50 px-2 py-3 font-medium dark:bg-white/[3%]"
                        >
                          <div className="flex items-center space-x-2">
                            <div className="h-4 w-24 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
                            <div className="h-5 w-8 flex-shrink-0 animate-pulse rounded-full bg-gray-200 dark:bg-gray-700" />
                            <div className="h-5 w-8 flex-shrink-0 animate-pulse rounded-full bg-gray-200 dark:bg-gray-700" />
                          </div>
                        </td>
                      </tr>
                      {new Array(module).fill(null).map((event, index) => {
                        return (
                          <tr key={index} className="group align-top">
                            <td className="px-2 py-4">
                              <div className="h-4 w-24 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
                            </td>
                            <td className="px-2 py-4">
                              <div className="flex items-center space-x-2">
                                <div className="h-5 w-5 flex-shrink-0 animate-pulse rounded-full bg-gray-200 dark:bg-gray-700" />
                                <div className="h-4 w-16 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
                              </div>
                            </td>
                            <td className="px-2 py-4">
                              <div className="h-4 w-8 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
                            </td>
                            <td className="px-2 py-4">
                              <div className="flex items-center space-x-2">
                                <div className="h-5 w-5 flex-shrink-0 animate-pulse rounded-full bg-gray-200 dark:bg-gray-700" />
                                <div className="h-4 w-16 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
                              </div>
                            </td>
                            <td className="px-2 py-4">
                              <div className="h-4 w-12 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
                            </td>
                            <td className="px-2 py-4 text-right">
                              <div className="float-right h-4 w-12 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
                            </td>
                          </tr>
                        )
                      })}
                      <tr>
                        <td
                          className="border-t px-2 py-4 text-right dark:border-white/10"
                          colSpan={6}
                        >
                          <div className="float-right h-4 w-20 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
                        </td>
                      </tr>
                    </React.Fragment>
                  )
                })}
              </React.Fragment>
            )
          })}
          <tr>
            <td
              className="border-t-2 px-2 pb-4 pt-8 text-right text-sm dark:border-white/10"
              colSpan={6}
            >
              <div className="float-right h-6 w-36 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}

export default PublicStatement
