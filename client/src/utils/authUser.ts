import { IAccountType } from '~/types'

// Super basic email validation
export const isValidEmail = (emailToTest: string): boolean => {
  const atPos = emailToTest.indexOf('@')
  const dotPos = emailToTest.lastIndexOf('.')

  if (atPos === 0) return false
  if (dotPos - atPos <= 1) return false
  if (dotPos === emailToTest.length - 1) return false

  return true
}

export const canWatchAccount = (account: IAccountType): boolean => {
  return account.type === 'user'
}
