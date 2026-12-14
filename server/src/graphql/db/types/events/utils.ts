import { BaseType } from '../utils'

export type BaseAccountEvent = BaseType & {
  timestamp: number
  account: string
  logIndex: number
  upstreamAccount: string
}
