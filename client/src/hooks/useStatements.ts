import { useCallback, useEffect, useState } from 'react'

import moment from 'moment'

import { useAppDispatch } from '~/hooks/redux'
import { useActiveOrgId } from '~/hooks/useActiveOrg'
import { useServerRequests } from '~/hooks/useRequests'
import { authActions } from '~/store/authSlice'
import { BackendStatement, IPublicStatement } from '~/types'

export type StatementForm = {
  from: Date
  to: Date
  wallet: string
  chains: number[]
}

export const usePublicStatement: (statementId: string) => {
  statement: IPublicStatement | undefined
  isLoading: boolean
  refetch: () => Promise<IPublicStatement | undefined>
} = (statementId) => {
  const { isProcessing, serverGetRequest } = useServerRequests()
  const [statement, setStatement] = useState<IPublicStatement>()

  const fetchPublicStatement = useCallback(async () => {
    const result = await serverGetRequest<{
      statement: IPublicStatement
    }>({
      path: `/api/public/statements/${statementId}`,
      onError: () => setStatement(undefined),
    })
    return result?.data.statement
  }, [serverGetRequest, statementId])

  useEffect(() => {
    fetchPublicStatement().then(
      (statement) => statement && setStatement(statement),
    )
  }, [fetchPublicStatement])

  return {
    statement,
    isLoading: isProcessing,
    refetch: fetchPublicStatement,
  }
}

export const useStatements: () => {
  createStatement: (
    data: StatementForm,
    name: string,
    onSuccess?: (statementId: string) => void,
  ) => void
  removeStatement: (statementId: string, onSuccess?: () => void) => void
  renameStatement: (
    statementId: string,
    name: string,
    onSuccess?: () => void,
  ) => void
  isProcessing: boolean
} = () => {
  const { isProcessing, serverPostRequest } = useServerRequests()
  const orgId = useActiveOrgId()
  const dispatch = useAppDispatch()

  const createStatement = useCallback(
    async (data: StatementForm, name, onSuccess) => {
      if (!orgId) throw new Error('Org id required')

      const result = await serverPostRequest<{ statement: BackendStatement }>({
        path: '/api/org/account/statement/add',
        params: {
          ...data,
          from: moment(data.from).format('YYYY-MM-DD'),
          to: moment(data.to).format('YYYY-MM-DD'),
          orgId,
          name,
          wallets: [data.wallet], // Currently restricted to a single wallet
          isPublic: true,
        },
      })

      if (result) {
        if (onSuccess) {
          onSuccess(result.data.statement.id)
        }
        dispatch(authActions.addStatement(result.data.statement))
      }
    },
    [dispatch, orgId, serverPostRequest],
  )

  const removeStatement = useCallback(
    async (statementId: string, onSuccess) => {
      const result = await serverPostRequest({
        path: '/api/org/account/statement/remove',
        params: {
          statementId,
        },
      })

      if (result) {
        dispatch(authActions.removeStatement(statementId))
        if (onSuccess) {
          onSuccess()
        }
      }
    },
    [dispatch, serverPostRequest],
  )

  const renameStatement = useCallback(
    async (statementId: string, name: string, onSuccess) => {
      const result = await serverPostRequest<{
        statement: Omit<BackendStatement, 'wallets'>
      }>({
        path: '/api/org/account/statement/update',
        params: {
          statementId,
          name,
        },
      })

      if (result) {
        dispatch(authActions.updateStatement(result.data.statement))
        if (onSuccess) {
          onSuccess()
        }
      }
    },
    [dispatch, serverPostRequest],
  )

  return {
    createStatement,
    removeStatement,
    renameStatement,
    isProcessing,
  }
}
