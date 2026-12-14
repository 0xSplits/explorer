'use client'

import React, { useCallback } from 'react'

import {
  ComputerDesktopIcon,
  DocumentChartBarIcon,
} from '@heroicons/react/24/outline'
import { escapeRegExp, filter, max } from 'lodash'
import moment from 'moment'
import { FormProvider, useForm } from 'react-hook-form'
import { getAddress, isAddress } from 'viem'

import ChainLogo from '~/components/ChainLogo'
import EmptyState from '~/components/EmptyState'
import Group from '~/components/Group'
import List from '~/components/List'
import AddressSelectInput from '~/components/inputs/AddressSelectInput'
import DateInput from '~/components/inputs/DateInput'
import InputRow from '~/components/inputs/InputRow'
import MultiNetworkSelectInput from '~/components/inputs/custom/MultiNetworkSelectInput'
import OneColumnLayout from '~/components/page-layouts/OneColumnLayout'
import { AddressSelectOption } from '~/components/split-editor/ControllerSelector'
import Button from '~/components/ui/button'
import { SupportedChainId } from '~/constants/chains'
import { useAppSelector } from '~/hooks/redux'
import { useDisplayName } from '~/hooks/useENS'
import { useNavigation } from '~/hooks/useNavigation'
import { StatementForm, useStatements } from '~/hooks/useStatements'
import { useAllChainIds, useWatchedAddresses } from '~/hooks/utils'
import { selectAuthUser, selectStatements } from '~/store/authSlice'
import {
  selectWeb3Chain,
  selectWeb3ConnectedAddress,
} from '~/store/splitsSlice'
import { accountLookup } from '~/subgraph'
import { BackendStatement } from '~/types'

const Statements = (): JSX.Element => {
  return (
    <OneColumnLayout>
      <div className="space-y-8 lg:mt-16">
        <div className="text-3xl font-medium">Statements</div>
        <div className="max-w-prose text-sm leading-relaxed">
          Earnings statements show you how much a wallet has earned from each
          Splits contract. Easily share them with accountants, colleagues, and
          others using a public link or by downloading as a CSV file.
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <StatementsList />
          <div>
            <CreateStatementForm />
          </div>
        </div>
      </div>
    </OneColumnLayout>
  )
}

const StatementsList = (): JSX.Element => {
  const statements = Object.values(useAppSelector(selectStatements))
  return (
    <div>
      <div className="space-y-6 rounded-3xl bg-white p-6 dark:bg-black">
        {statements.length === 0 ? (
          <EmptyState
            icon={
              <>
                <DocumentChartBarIcon className="hidden h-8 w-8 lg:flex" />
                <ComputerDesktopIcon className="flex h-8 w-8 lg:hidden" />
              </>
            }
            title={
              <>
                <div className="hidden lg:block">
                  You haven&apos;t created any statements yet
                </div>
                <div className="block lg:hidden">
                  Mobile statement creation not yet supported
                </div>
              </>
            }
          >
            <div className="hidden text-gray-500 lg:block">
              Create one by entering the date range and wallet on the right
            </div>
            <div className="block text-gray-500 lg:hidden">
              Please use a desktop or larger screen to create a statement
            </div>
          </EmptyState>
        ) : (
          <List
            items={statements
              .sort((statement) => new Date(statement.createdAt).getTime())
              .map((statement) => ({
                meta: (
                  <ChainLogo
                    chainIds={statement.chains as SupportedChainId[]}
                  />
                ),
                href: {
                  path: `/statements/${statement.id}`,
                  newTab: false,
                },
                content: statement.name,
              }))}
          />
        )}
      </div>
    </div>
  )
}

const getDefaultStatementName = (
  data: StatementForm,
  walletName: string,
  statements: BackendStatement[],
): string => {
  const from = moment(data.from).format('YYYY_MM_DD')
  const to = moment(data.to).format('YYYY_MM_DD')
  const defaultNamePrefix = `${walletName} - Protocol Earnings - ${from}-${to}`

  // If no statements exist with this name, return it
  if (filter(statements, { name: defaultNamePrefix }).length === 0)
    return defaultNamePrefix

  // Otherwise, find the largest number in parentheses and increment it
  const regex = new RegExp(
    `^${escapeRegExp(defaultNamePrefix)}(?: \\((\\d+)\\))?$`,
  )
  const numbersInParentheses = statements
    .map((statement) => {
      const match = statement.name.match(regex)
      return match && match[1] ? parseInt(match[1], 10) : null
    })
    .filter((num) => num !== null) as number[]

  const largestNumber = max(numbersInParentheses) || 0
  return `${defaultNamePrefix} (${largestNumber + 1})`
}

const CreateStatementForm = (): JSX.Element => {
  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const authUser = useAppSelector(selectAuthUser)
  const statements = Object.values(useAppSelector(selectStatements))
  const chain = useAppSelector(selectWeb3Chain)

  const watchedAddresses = useWatchedAddresses({
    includeConnectedWallet: true,
  })

  const { createStatement, isProcessing } = useStatements()
  const navigate = useNavigation()
  const allChainIds = useAllChainIds()

  const methods = useForm<StatementForm>({
    mode: 'onChange',
    defaultValues: {
      from: new Date(new Date().setMonth(new Date().getMonth() - 1)),
      to: new Date(),
      chains: allChainIds,
      wallet: connectedAddress,
    },
  })

  const wallet = methods.watch('wallet')
  const isValidWallet = isAddress(wallet)
  const toDate = methods.watch('to')
  const walletDisplayName = useDisplayName(isValidWallet ? wallet : undefined)

  const onSubmit = useCallback(
    (data: StatementForm) => {
      const defaultName = getDefaultStatementName(
        data,
        walletDisplayName,
        statements,
      )
      createStatement(data, defaultName, (statementId) => {
        navigate(`/statements/${statementId}`)
      })
    },
    [createStatement, navigate, statements, walletDisplayName],
  )

  const { isValidating, errors } = methods.formState
  const isValid = Object.keys(errors).length === 0

  return (
    <FormProvider {...methods}>
      <form
        onSubmit={methods.handleSubmit(onSubmit)}
        autoComplete={'off'}
        spellCheck="false"
        className="hidden grid-cols-1 gap-4 rounded-3xl bg-white p-6 lg:grid dark:bg-black"
      >
        <div className="text-base font-medium">New Statement</div>
        <Group>
          <InputRow
            label="From"
            input={
              <DateInput
                control={methods.control}
                inputName="from"
                validationFunc={(date) => {
                  if (date > toDate) return 'After "to" date'
                  return true
                }}
              />
            }
          />
          <InputRow
            label="To"
            input={
              <DateInput
                control={methods.control}
                inputName="to"
                validationFunc={() => {
                  return true
                }}
              />
            }
          />
        </Group>
        <Group>
          <InputRow
            label="Wallet"
            input={
              <AddressSelectInput
                inputName={'wallet'}
                control={methods.control}
                setValue={methods.setValue}
                setError={methods.setError}
                options={watchedAddresses.map((address) => ({
                  value: address,
                  display: () => (
                    <AddressSelectOption
                      address={address}
                      isYou={address === connectedAddress}
                    />
                  ),
                }))}
                emptyText={'Select wallet'}
                validationFunc={async (addressInput) => {
                  if (!chain) return true

                  let address
                  try {
                    address = getAddress(addressInput)
                  } catch {
                    return 'Invalid address'
                  }

                  const accountData = await accountLookup(address, [chain.id])
                  if (accountData && accountData.type !== 'User') {
                    return 'Not EOA or Multisig'
                  }
                  return true
                }}
              />
            }
          />
          <InputRow
            label="Network"
            input={
              <MultiNetworkSelectInput
                control={methods.control}
                inputName={'chains'}
                setValue={methods.setValue}
                setError={methods.setError}
              />
            }
          />
        </Group>
        <Button
          fullWidth
          type="submit"
          eventName={'clickedGenerateStatement'}
          isLoading={isProcessing}
          eventProperties={{ wallet }}
          isDisabled={!isValid || !isValidWallet || isValidating || !authUser}
        >
          Generate statement
        </Button>
      </form>
    </FormProvider>
  )
}

export default Statements
