import { useMemo } from 'react'

import { groupBy, sortBy } from 'lodash'

import { SupportedChainId } from '~/constants/chains'
import { useAppSelector } from '~/hooks/redux'
import { selectAllLabeledAccounts } from '~/store/authSlice'
import { IAddress } from '~/types'

export type AddressBookData = {
  address: IAddress
  chainIds: SupportedChainId[]
  label: string
}

export function useAddressBookData() {
  const labeledAccounts = useAppSelector(selectAllLabeledAccounts)

  const data: AddressBookData[] = useMemo(() => {
    const labelData = Object.values(
      groupBy(labeledAccounts, ({ label, address }) => `${label}-${address}`),
    ).map((group) => {
      const [first] = group
      const chainIds = group.map((entry) => entry.chainId)
      return {
        ...first,
        label: first.label ?? '',
        chainIds,
      }
    })

    return sortBy(labelData, 'address')
  }, [labeledAccounts])

  return data
}
