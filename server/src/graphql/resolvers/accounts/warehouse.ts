import { WarehouseWithdrawConfig } from '../../db/types'
import { accountResolver } from './utils'
import { ContextValue } from '../utils'

export const warehouseResolvers = {
  WarehouseWithdrawConfig: {
    account: (
      parent: WarehouseWithdrawConfig,
      _: never,
      contextValue: ContextValue,
    ) => {
      const accountData = {
        accountId: parent.account,
        _gsChain: parent._gsChain,
      }
      return accountResolver(accountData, _, contextValue)
    },
  },
}
