'use client'

import React from 'react'

import { Control, FieldValues, Path } from 'react-hook-form'

import Group from '~/components/Group'
import Message from '~/components/Message'
import { LookupSection } from '~/components/admin/utils'
import TextInput from '~/components/inputs/TextInput'
import Button from '~/components/ui/button'
import { SupportedChainId } from '~/constants/chains'
import { AuthUser, IAddress, BackendPasskey } from '~/types'

type LookupForm = {
  user: string
}

type LookupUser = AuthUser & {
  userId: string
}

type LabelAccount = {
  chainId: string
  address: string
  label?: string
}

type WatchedAccount = {
  chainId: SupportedChainId
  address: IAddress
}

export type LookupSearchResult = {
  email: string
  userId: string
  createdAt: string
}

export type LookupUserData = {
  user: LookupUser
  personalOrg: {
    id: string
    betaAccess: boolean
  }
  teamOrgs: {
    id: string
    name: string
  }[]
  labels: LabelAccount[]
  watchedAccounts: WatchedAccount[]
  passkeys: BackendPasskey[]
  searchResults: LookupSearchResult[]
}

export const LookupForm = <FormType extends FieldValues>({
  onSubmit,
  isProcessing,
  hasNoResults = false,
  control,
  title,
  inputName,
  placeholder = 'Enter search query',
}: {
  onSubmit: () => Promise<unknown>
  isProcessing?: boolean
  hasNoResults?: boolean
  control: Control<FormType>
  title: string
  inputName: Path<FormType>
  placeholder: string
}): JSX.Element => {
  return (
    <div className="space-y-4">
      <LookupSection title={title}>
        <>
          <form
            onSubmit={onSubmit}
            className="flex w-full flex-row items-center gap-4"
          >
            <div className="grow">
              <Group>
                <TextInput
                  control={control}
                  inputName={inputName}
                  placeholder={placeholder}
                  autoFocus={true}
                />
              </Group>
            </div>
            <div className="shrink-0 grow-0">
              <Button isLoading={isProcessing} type="submit">
                Search
              </Button>
            </div>
          </form>
          {hasNoResults && (
            <div className="pt-4">
              <Message variant="warning">Search returned no results</Message>
            </div>
          )}
        </>
      </LookupSection>
    </div>
  )
}

export default LookupForm
