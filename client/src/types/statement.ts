import { IAddress } from '.'

export type IPublicStatementEvent = {
  date: Date
  tokenData: {
    address: IAddress
    symbol: string
    logoUri: string
  }
  total: number
  share: number
  earned: number
  price: number
  amount: number
}

export type IPublicStatementModule = {
  type: string
  address: IAddress
  name: string
  totalAmount: number
  events: IPublicStatementEvent[]
  chain: number
}

export type IPublicStatementWallet = {
  accountId: string
  address: IAddress
  label: string
  totalEarned: number
  modules: IPublicStatementModule[]
}

export type IPublicStatement = {
  id: string
  createdAt: Date
  updatedAt: Date
  orgId: string
  email: string
  name: string
  from: Date
  to: Date
  chain: string
  chains: number[]
  is_public: boolean
  totalEarned: number
  wallets: IPublicStatementWallet[]
}
