'use client'

import React, { useEffect } from 'react'

import { find } from 'lodash'

import OneColumnLayout from '~/components/page-layouts/OneColumnLayout'
import PublicStatement from '~/components/statements/PublicStatement'
import { useAppSelector } from '~/hooks/redux'
import { useNavigation } from '~/hooks/useNavigation'
import { usePublicStatement } from '~/hooks/useStatements'
import { selectStatements } from '~/store/authSlice'

function Page({ params }: { params: { statementId: string } }) {
  const { statementId } = params
  const { statement, isLoading, refetch } = usePublicStatement(statementId)

  const statements = useAppSelector(selectStatements)
  const statementFromStore = find(Object.values(statements), {
    id: statementId,
  })
  const navigate = useNavigation()

  useEffect(() => {
    if (!statementFromStore && statement && !isLoading) {
      refetch().then((statement) =>
        statement
          ? navigate(`/statements/${statementId}/share`)
          : navigate(`/statements`),
      )
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statementFromStore, navigate, statementId, statement])

  return (
    <>
      {/* Dynamically override title instead of exporting static metadata */}
      <title>{`${statementFromStore?.name ?? statement?.name} | Protocol`}</title>

      <OneColumnLayout>
        {statementFromStore ? (
          <PublicStatement
            statementName={statementFromStore?.name}
            statement={statement}
            isEditing={true}
            isLoading={isLoading}
          />
        ) : (
          <div className="mx-auto max-w-lg rounded border bg-gray-50 p-4 text-center dark:border-gray-700 dark:bg-gray-700/20">
            This page does not exist, or you do not have permission to view it.
          </div>
        )}
      </OneColumnLayout>
    </>
  )
}

export default Page
