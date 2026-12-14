import { mergeWith } from 'lodash'
import { formatUnits, parseUnits } from 'viem'

import { ZERO } from '~/constants/splits'
import { IBalance } from '~/types'

export const getNumberFromBigNumber: (arg0: bigint, arg1?: number) => number = (
  bigNumber,
  decimals = 18,
) => {
  return parseFloat(formatUnits(bigNumber, decimals))
}

export const getBigNumberFromNumber: (arg0: number, arg1?: number) => bigint = (
  number,
  decimals = 18,
) => {
  let value = number.toString()
  if (value.includes('e') || value.includes('E')) {
    // parseUnits sometimes explodes when it receives some large strings with
    // scientific notation so this function expands the exponent
    value = scientificToDecimal(number)
  }
  return parseUnits(value, decimals)
}

const scientificToDecimal = (number: number) => {
  return number.toLocaleString('en-US', { useGrouping: false })
}

export const roundToDecimals: (arg0: number, arg1: number) => number = (
  num,
  decimals,
) => {
  const multiplier = Math.pow(10, decimals)
  return Math.round((num + Number.EPSILON) * multiplier) / multiplier
}

export const daysToSeconds: (arg0: number) => number = (numDays) => {
  return numDays * 24 * 60 * 60
}

export const getPercentFromBigNumbers: (
  arg0: bigint,
  arg1: bigint,
  arg2: number,
) => number = (numerator, denominator, numDecimals) => {
  if (denominator === ZERO) throw new Error('Trying to divide by zero')

  return (
    roundToDecimals(Number(numerator) / Number(denominator), 2 + numDecimals) *
    100
  )
}

export const getBigNumberFromPercent = (
  value: number,
  total: number,
): bigint => {
  return (BigInt(Math.round(total * 100)) * BigInt(value)) / BigInt(10000)
}

export const getBigNumberFromDecimal = (
  value: number,
  total: number,
): bigint => {
  return BigInt(Math.round(total * value) / 100)
}

export const countDecimals = (value: number): number => {
  if (Math.floor(value) === value) {
    return 0
  }

  return value.toString().split('.')[1].length || 0
}

export const mergeBalances = (balances: IBalance[]): IBalance => {
  return mergeWith({}, ...balances, (o: bigint, s: bigint) => (o ?? ZERO) + s)
}
