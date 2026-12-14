import { createSelector, createSlice, PayloadAction } from '@reduxjs/toolkit'
import { Dictionary, NumericDictionary, each } from 'lodash'

import { SupportedChainId } from '~/constants/chains'
import { IAccount, IAddress } from '~/types'
import { getAddress } from '~/utils/addresses'

import type { RootState } from '~/store/store'

type IResolveEnsCallPayload = {
  ens: string | undefined
  account: IAccount
}[]

type IResolveLabelCallPayload = {
  label: string
  account: IAccount
}[]

export type PendingCalls = NumericDictionary<Dictionary<boolean>>
export type ResolvedCalls = NumericDictionary<Dictionary<string | undefined>>

interface EnsState {
  pendingEnsCalls: PendingCalls
  ensCache: ResolvedCalls
  pendingLabelCalls: PendingCalls
  labelsCache: ResolvedCalls
}

const initialState: EnsState = {
  pendingEnsCalls: {},
  ensCache: {},
  pendingLabelCalls: {},
  labelsCache: {},
}

export const ensSlice = createSlice({
  name: 'ens',
  initialState,
  reducers: {
    clearEns: (state) => {
      state.ensCache = {}
    },
    addEnsCall: (state, action: PayloadAction<IAccount>) => {
      const { address, chainId } = action.payload
      state.ensCache[chainId] = state.ensCache[chainId] ?? {}
      state.pendingEnsCalls[chainId] = state.pendingEnsCalls[chainId] ?? {}
      if (
        address in state.ensCache[chainId] ||
        state.pendingEnsCalls[chainId][address]
      )
        return
      state.pendingEnsCalls[chainId][address] = true
    },
    resolveEnsCall: (state, action: PayloadAction<IResolveEnsCallPayload>) => {
      const accounts = action.payload
      each(accounts, (ensCall) => {
        const { chainId, address } = ensCall.account
        state.ensCache[chainId] = state.ensCache[chainId] ?? {}
        state.ensCache[chainId][address] = ensCall.ens
        delete state.pendingEnsCalls[chainId]?.[address]
      })
    },
    addLabelCall: (state, action: PayloadAction<IAccount>) => {
      const { address, chainId } = action.payload
      state.labelsCache[chainId] = state.labelsCache[chainId] ?? {}
      state.pendingLabelCalls[chainId] = state.pendingLabelCalls[chainId] ?? {}
      if (
        address in state.labelsCache[chainId] ||
        state.pendingLabelCalls[chainId][address]
      )
        return
      state.pendingLabelCalls[chainId][address] = true
    },
    resolveLabelCall: (
      state,
      action: PayloadAction<IResolveLabelCallPayload>,
    ) => {
      each(action.payload, (labelCall) => {
        const { address, chainId } = labelCall.account
        state.labelsCache[chainId] = state.labelsCache[chainId] ?? {}
        state.labelsCache[chainId][address] = labelCall.label
        delete state.pendingLabelCalls[chainId]?.[address]
      })
    },
  },
})

export const ensActions = ensSlice.actions

export const selectPendingEnsCalls = (state: RootState): PendingCalls =>
  state.ens.pendingEnsCalls

export const selectPendingEnsCall = createSelector(
  selectPendingEnsCalls,
  (_: RootState, address?: IAddress, chainId?: SupportedChainId) => ({
    address,
    chainId,
  }),
  (pendingEnsCalls, account) => {
    const { address, chainId } = account
    if (!address) return false
    if (!chainId) return false

    return pendingEnsCalls[chainId]?.[getAddress(address)]
  },
)

export const selectEnsCache = (state: RootState): ResolvedCalls =>
  state.ens.ensCache

export const selectEns = createSelector(
  selectEnsCache,
  (_: RootState, address?: IAddress, chainId?: SupportedChainId) => ({
    address,
    chainId,
  }),
  (ensCache, account) => {
    const { address, chainId } = account
    if (!address) return
    if (!chainId) return

    return ensCache[chainId]?.[getAddress(address)]
  },
)

export const selectEnsList = createSelector(
  selectEnsCache,
  (_: RootState, accounts: IAccount[]) => accounts,
  (ensCache, accounts) => {
    return accounts.map(
      ({ address, chainId }) => ensCache[chainId]?.[getAddress(address)],
    )
  },
)

export const selectPendingLabelCalls = (state: RootState): PendingCalls =>
  state.ens.pendingLabelCalls

const selectEnsLabels = (state: RootState): ResolvedCalls =>
  state.ens.labelsCache

export const selectLabel = createSelector(
  selectEnsLabels,
  (_: RootState, address?: IAddress, chainId?: SupportedChainId) => ({
    address,
    chainId,
  }),
  (ensLabels, account) => {
    const { address, chainId } = account
    if (!address) return
    if (!chainId) return

    return ensLabels[chainId]?.[getAddress(address)]
  },
)
export const selectLabelList = createSelector(
  selectEnsLabels,
  (_: RootState, accounts: IAccount[]) => accounts,
  (ensLabels, accounts) => {
    return accounts.map(
      ({ address, chainId }) => ensLabels[chainId]?.[getAddress(address)],
    )
  },
)
