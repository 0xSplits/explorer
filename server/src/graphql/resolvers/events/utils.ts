import { AccountEvent } from '../../db/types/events'
import { accountResolver } from '../accounts/utils'
import { ContextValue } from '../utils'

export const baseEventResolvers = {
  account: (parent: AccountEvent, _: never, contextValue: ContextValue) => {
    const accountData = { accountId: parent.account, _gsChain: parent._gsChain }
    return accountResolver(accountData, _, contextValue)
  },
  upstreamAccount: (
    parent: AccountEvent,
    _: never,
    contextValue: ContextValue,
  ) => {
    if (!parent.upstreamAccount) return // Not all events have an upstreamAccount

    const accountData = {
      accountId: parent.upstreamAccount,
      _gsChain: parent._gsChain,
    }
    return accountResolver(accountData, _, contextValue)
  },
}
