import { createSelector, createSlice, PayloadAction } from '@reduxjs/toolkit'
import { uniq } from 'lodash'

import { SupportedChainId } from '~/constants/chains'
import { RootState } from '~/store/store'
import {
  AuthUser,
  BackendAccount,
  BackendAccountDict,
  BackendTokenDict,
  BackendToken,
  IAddress,
  BackendStatement,
  StatementDict,
  BackendAccountMultichain,
  IAccount,
  Multichain,
  BackendApiKey,
  ApiKeyDict,
  AuthData,
  PasskeyDict,
  BackendPasskey,
} from '~/types'
import { isTestnet } from '~/utils'
import { getAddress } from '~/utils/addresses'
import { getHighestPriorityLabel } from '~/utils/ens'

interface AuthState {
  isLoadingAuthUser: boolean
  authUser?: AuthUser
  watching: Multichain<BackendAccountDict>
  subscribed: Multichain<BackendAccountDict>
  labels: Multichain<BackendAccountDict>
  settings: {
    tokenWhitelist: Multichain<BackendTokenDict>
    tokenBlocklist: Multichain<BackendTokenDict>
    testnetMode: boolean | undefined
  }
  statements: StatementDict
  apiKeys: ApiKeyDict
  passkeys: PasskeyDict
}

const initialState: AuthState = {
  isLoadingAuthUser: false,
  watching: {},
  subscribed: {},
  labels: {},
  settings: {
    tokenWhitelist: {},
    tokenBlocklist: {},
    testnetMode: undefined,
  },
  statements: {},
  apiKeys: {},
  passkeys: {},
}

const aggregateBackendAccounts = (
  backendAccounts: BackendAccountMultichain[],
): Multichain<BackendAccountDict> => {
  return backendAccounts.reduce((acc, backendAccount) => {
    const chainId = parseInt(backendAccount.chainId) as SupportedChainId
    acc[chainId] = acc[chainId] ?? {}
    acc[chainId][backendAccount.address] = { ...backendAccount, chainId }
    return acc
  }, {} as Multichain<BackendAccountDict>)
}

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setIsLoadingAuthUser: (state, action: PayloadAction<boolean>) => {
      state.isLoadingAuthUser = action.payload
    },
    setAuthData: (
      state,
      action: PayloadAction<{
        authData: AuthData
        testnetMode: boolean | undefined
      }>,
    ) => {
      const { authData, testnetMode } = action.payload
      state.isLoadingAuthUser = false
      state.authUser = authData.user
      state.watching = aggregateBackendAccounts(authData.watching)
      state.subscribed = aggregateBackendAccounts(authData.subscribed)
      state.labels = aggregateBackendAccounts(authData.labels)
      state.settings.tokenWhitelist = authData.settings.tokenWhitelist.reduce(
        (acc, backendToken) => {
          const chainId = parseInt(backendToken.chainId) as SupportedChainId
          acc[chainId] = acc[chainId] ?? {}
          acc[chainId][backendToken.address] = { ...backendToken, chainId }
          return acc
        },
        {} as Multichain<BackendTokenDict>,
      )
      state.settings.tokenBlocklist = authData.settings.tokenBlocklist.reduce(
        (acc, backendToken) => {
          const chainId = parseInt(backendToken.chainId) as SupportedChainId
          acc[chainId] = acc[chainId] ?? {}
          acc[chainId][backendToken.address] = { ...backendToken, chainId }
          return acc
        },
        {} as Multichain<BackendTokenDict>,
      )
      state.settings.testnetMode = testnetMode
      state.statements = authData.statements.reduce((acc, backendStatement) => {
        acc[backendStatement.id] = backendStatement
        return acc
      }, {} as StatementDict)
      state.apiKeys = authData.apiKeys.reduce((acc, backendApiKey) => {
        acc[backendApiKey.id] = backendApiKey
        return acc
      }, {} as ApiKeyDict)
      state.passkeys = authData.passkeys.reduce((acc, backendPasskey) => {
        acc[backendPasskey.id] = backendPasskey
        return acc
      }, {} as PasskeyDict)
    },
    clearAuthData: (state) => {
      state.authUser = undefined
      state.watching = {}
      state.labels = {}
      state.settings.tokenWhitelist = {}
      state.settings.tokenBlocklist = {}
    },
    addOrg: (state, action: PayloadAction<AuthUser['orgs'][0]>) => {
      state.authUser?.orgs.push(action.payload)
    },
    setAuthUserEmail: (state, action: PayloadAction<string>) => {
      if (state.authUser) state.authUser.email = action.payload
    },
    setAuthUserNotificationsEnabled: (
      state,
      action: PayloadAction<boolean>,
    ) => {
      if (state.authUser) state.authUser.notificationsEnabled = action.payload
    },
    addWatchedAccount: (state, action: PayloadAction<BackendAccount>) => {
      const { chainId, address } = action.payload
      state.watching[chainId] = state.watching[chainId] ?? {}
      state.watching[chainId][address] = action.payload
    },
    removeWatchedAccount: (
      state,
      action: PayloadAction<{
        chainId: number
        address: IAddress
      }>,
    ) => {
      delete state.watching[action.payload.chainId]?.[action.payload.address]
    },
    updateWatchedAccount: (
      state,
      action: PayloadAction<{
        address: IAddress
        newAccountId: string
        chainId: number
      }>,
    ) => {
      const { address, newAccountId, chainId } = action.payload
      if (state.watching[chainId]?.[address]) {
        state.watching[chainId][address].accountId = newAccountId
      }
    },
    addSubscribedAccount: (state, action: PayloadAction<BackendAccount>) => {
      const { chainId, address } = action.payload
      state.subscribed[chainId] = state.subscribed[chainId] ?? {}
      state.subscribed[chainId][address] = action.payload
    },
    removeSubscribedAccount: (state, action: PayloadAction<IAccount>) => {
      const { chainId, address } = action.payload
      delete state.subscribed[chainId]?.[address]
    },
    updateSubscribedAccount: (
      state,
      action: PayloadAction<{
        address: IAddress
        newAccountId: string
        chainId: number
      }>,
    ) => {
      const { address, newAccountId, chainId } = action.payload
      if (state.subscribed[chainId]?.[address]) {
        state.subscribed[chainId][address].accountId = newAccountId
      }
    },
    addLabeledAccounts: (state, action: PayloadAction<BackendAccount[]>) => {
      action.payload.map((account) => {
        const { chainId, address } = account
        state.labels[chainId] = state.labels[chainId] ?? {}
        state.labels[chainId][address] = account
      })
    },
    removeLabeledAccount: (state, action: PayloadAction<IAccount>) => {
      const { address, chainId } = action.payload
      delete state.labels[chainId]?.[address]
    },
    setTokenWhitelist: (state, action: PayloadAction<BackendToken[]>) => {
      state.settings.tokenWhitelist = action.payload.reduce(
        (acc, backendToken) => {
          acc[backendToken.chainId] = acc[backendToken.chainId] ?? {}
          acc[backendToken.chainId][backendToken.address] = backendToken
          return acc
        },
        {} as Multichain<BackendTokenDict>,
      )
    },
    removeTokenBlocklistTokens: (state, action: PayloadAction<IAccount[]>) => {
      action.payload.forEach(({ address, chainId }) => {
        delete state.settings.tokenBlocklist[chainId]?.[address]
      })
    },
    addStatement: (state, action: PayloadAction<BackendStatement>) => {
      const statement = action.payload
      state.statements[statement.id] = statement
    },
    removeStatement: (state, action: PayloadAction<string>) => {
      const statementId = action.payload
      delete state.statements[statementId]
    },
    updateStatement: (
      state,
      action: PayloadAction<Omit<BackendStatement, 'wallets'>>,
    ) => {
      const statement = action.payload
      state.statements[statement.id] = {
        ...state.statements[statement.id],
        ...statement,
      }
    },
    removeApiKey: (state, action: PayloadAction<string>) => {
      const keyId = action.payload
      delete state.apiKeys[keyId]
    },
    addApiKey: (state, action: PayloadAction<BackendApiKey>) => {
      const keyData = action.payload
      state.apiKeys[keyData.id] = keyData
    },
    updateTestnetMode: (state, action: PayloadAction<boolean>) => {
      state.settings.testnetMode = action.payload
    },
    removePasskey: (state, action: PayloadAction<string>) => {
      const passkeyId = action.payload
      delete state.passkeys[passkeyId]
    },
    addPasskey: (state, action: PayloadAction<BackendPasskey>) => {
      const passkeyData = action.payload
      state.passkeys[passkeyData.id] = passkeyData
    },
    updatePasskey: (
      state,
      action: PayloadAction<{
        id: string
        name: string
      }>,
    ) => {
      const { id, name } = action.payload
      state.passkeys[id].name = name
    },
  },
})

export const authActions = authSlice.actions

export const selectIsLoadingAuthUser = (state: RootState): boolean =>
  state.auth.isLoadingAuthUser
export const selectAuthUser = (state: RootState): AuthUser | undefined =>
  state.auth.authUser

export const selectWatchedAccounts = (
  state: RootState,
): Multichain<BackendAccountDict> => state.auth.watching
export const selectSubscribedAccounts = (
  state: RootState,
): Multichain<BackendAccountDict> => state.auth.subscribed
export const selectLabeledAccounts = (
  state: RootState,
): Multichain<BackendAccountDict> => state.auth.labels
export const selectTokenWhitelist = (
  state: RootState,
): Multichain<BackendTokenDict> => state.auth.settings.tokenWhitelist
export const selectTokenBlocklist = (
  state: RootState,
): Multichain<BackendTokenDict> => state.auth.settings.tokenBlocklist

// NOTE: If not set, local storage will return undefined. Should only be used for initial setup
export const selectTestnetModeInit = (state: RootState): boolean | undefined =>
  state.auth.settings.testnetMode

// Use this selector to get the testnet mode
export const selectTestnetMode = (state: RootState): boolean =>
  state.auth.settings.testnetMode ?? false

export const selectStatements = (state: RootState): StatementDict =>
  state.auth.statements
export const selectApiKeys = (state: RootState): ApiKeyDict =>
  state.auth.apiKeys

export const selectPasskeys = (state: RootState): PasskeyDict =>
  state.auth.passkeys

export const selectAllWatchedAccounts = createSelector(
  selectWatchedAccounts,
  selectTestnetMode,
  (watchedAccounts, testnetMode) => {
    return Object.values(watchedAccounts)
      .flatMap((accounts) => Object.values(accounts))
      .filter((account) => isTestnet(account.chainId) === testnetMode)
  },
)
export const selectWatchedAddresses = createSelector(
  selectAllWatchedAccounts,
  (accounts) => {
    return uniq(accounts.map(({ address }) => address))
  },
)
export const selectTokenWhitelistTokens = createSelector(
  selectTokenWhitelist,
  (tokenWhitelist) => {
    return Object.values(tokenWhitelist).flatMap((tokens) =>
      Object.values(tokens),
    )
  },
)
export const selectTokenBlocklistTokens = createSelector(
  selectTokenBlocklist,
  (tokenBlocklist) => {
    return Object.values(tokenBlocklist).flatMap((tokens) =>
      Object.values(tokens),
    )
  },
)
export const selectWatchedAccountId = createSelector(
  selectWatchedAccounts,
  (_: RootState, address: IAddress, chainId: SupportedChainId) => ({
    address,
    chainId,
  }),
  (watchedAccounts, account) => {
    const { chainId, address } = account
    return watchedAccounts[chainId]?.[address]?.accountId
  },
)
export const selectSubscribedAccountId = createSelector(
  selectSubscribedAccounts,
  (_: RootState, address: IAddress, chainId: SupportedChainId) => ({
    address,
    chainId,
  }),
  (subscribedAccounts, account) => {
    const { chainId, address } = account
    return subscribedAccounts[chainId]?.[address]?.accountId
  },
)

export const selectAllLabeledAccounts = createSelector(
  selectLabeledAccounts,
  selectTestnetMode,
  (labeledAccounts, testnetMode) => {
    return Object.values(labeledAccounts)
      .flatMap((accounts) => Object.values(accounts))
      .filter((account) => isTestnet(account.chainId) === testnetMode)
  },
)

export const selectLabeledAccountData = createSelector(
  selectLabeledAccounts,
  (_: RootState, address?: IAddress, chainId?: SupportedChainId) => ({
    address,
    chainId,
  }),
  (labeledAccounts, account) => {
    const { chainId, address } = account
    if (!address) return
    if (!chainId) return
    return labeledAccounts[chainId]?.[getAddress(address)]
  },
)
export const selectLabeledAddressData = createSelector(
  selectLabeledAccounts,
  selectTestnetMode,
  (_: RootState, address: IAddress) => address,
  (labeledAccounts, testnetMode, address) => {
    return Object.values(labeledAccounts)
      .flatMap((accounts) => Object.values(accounts))
      .filter((account) => getAddress(account.address) === getAddress(address))
      .filter(({ chainId }) => isTestnet(chainId) === testnetMode)
  },
)
export const selectLabel = createSelector(
  selectLabeledAccounts,
  selectTestnetMode,
  (_: RootState, address?: IAddress, chainId?: SupportedChainId) => ({
    address,
    chainId,
  }),
  (labeledAccounts, testnetMode, { address, chainId }) => {
    if (!address) return

    if (chainId) {
      return labeledAccounts[chainId]?.[getAddress(address)]?.label
    } else {
      return getHighestPriorityLabel(
        Object.values(labeledAccounts)
          .flatMap((accounts) => Object.values(accounts))
          .filter(
            (account) => getAddress(account.address) === getAddress(address),
          )
          .filter(({ chainId }) => isTestnet(chainId) === testnetMode),
      )
    }
  },
)
export const selectLabeledAccountListData = createSelector(
  selectLabeledAccounts,
  (_: RootState, accounts: IAccount[]) => accounts,
  (labeledAccounts, accounts) => {
    return accounts.map(
      ({ address, chainId }) => labeledAccounts[chainId]?.[getAddress(address)],
    )
  },
)
