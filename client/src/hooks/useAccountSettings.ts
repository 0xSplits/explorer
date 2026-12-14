import { useCallback } from 'react'

import { useAppDispatch, useAppSelector } from '~/hooks/redux'
import { useActiveOrgId } from '~/hooks/useActiveOrg'
import { useServerRequests } from '~/hooks/useRequests'
import { authActions } from '~/store/authSlice'
import { selectWeb3Chain } from '~/store/splitsSlice'
import { BackendToken, IAccount } from '~/types'

export const useAccountSettings: () => {
  setTokenWhitelist: (
    tokens: IAccount[],
    options?: {
      hideProcessing?: boolean
      hideSuccess?: boolean
      onError?: () => void
    },
  ) => Promise<BackendToken[] | void>
} = () => {
  const appDispatch = useAppDispatch()

  const { serverPostRequest } = useServerRequests()

  const chain = useAppSelector(selectWeb3Chain)
  const orgId = useActiveOrgId()

  const setTokenWhitelist = useCallback(
    async (tokens: IAccount[], options) => {
      if (!chain || !orgId) return

      const result = await serverPostRequest<{ tokens: BackendToken[] }>({
        path: '/api/org/token/whitelist/save',
        params: {
          tokens,
          orgId,
        },
        processingMessage: options?.hideProcessing
          ? undefined
          : 'Saving whitelist...',
        successMessage: options?.hideSuccess ? undefined : 'Whitelist saved!',
        onError: options?.onError,
      })

      if (result) {
        appDispatch(authActions.setTokenWhitelist(result.data.tokens))
        appDispatch(authActions.removeTokenBlocklistTokens(result.data.tokens))
      }

      return result?.data.tokens
    },
    [chain, orgId, appDispatch, serverPostRequest],
  )

  return {
    setTokenWhitelist,
  }
}
