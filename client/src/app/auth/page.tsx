'use client'

import React, { useEffect, useRef } from 'react'

import { useSearchParams } from 'next/navigation'
import { useCookies } from 'react-cookie'
import { toast } from 'sonner'

import LoadingIndicator from '~/components/LoadingIndicator'
import {
  SPLITS_ACTIVE_ORG_COOKIE,
  SPLITS_AUTH_TOKEN_COOKIE,
} from '~/constants/cookies'
import { useAppDispatch } from '~/hooks/redux'
import { useNavigation } from '~/hooks/useNavigation'
import { useServerRequests } from '~/hooks/useRequests'
import { authActions } from '~/store/authSlice'

export default function Auth(): JSX.Element {
  const appDispatch = useAppDispatch()
  const navigate = useNavigation()
  const searchParams = useSearchParams()
  const verifyToken = searchParams?.get('verifyToken')
  const nextPath = searchParams?.get('nextPath')

  const { serverPostRequest } = useServerRequests()
  const [cookies, setCookie] = useCookies([
    SPLITS_AUTH_TOKEN_COOKIE.name,
    SPLITS_ACTIVE_ORG_COOKIE.name,
  ])

  const attemptedVerification = useRef(false)

  useEffect(() => {
    const submitVerifyRequest = async () => {
      const activeOrgId = cookies[SPLITS_ACTIVE_ORG_COOKIE.name]
      const result = await serverPostRequest<{
        message?: string
        activeOrgId?: string
        activeOrgName?: string
      }>({
        path: '/api/auth/verify',
        params: { verifyToken, activeOrgId, appSource: 'explorer' },
      })

      // TODO: test errors out here. Maybe we should always redirect
      // even if we don't get a valid auth token back.
      // Got stuck on this page for invalid edit email, should handle that better
      if (result) {
        appDispatch(authActions.setIsLoadingAuthUser(true))
        const newAuthToken = result.headers.authorization

        if (result.data.message) {
          toast.success(result.data.message, { duration: 5000 })
        }

        if (newAuthToken) {
          setCookie(
            SPLITS_AUTH_TOKEN_COOKIE.name,
            newAuthToken,
            SPLITS_AUTH_TOKEN_COOKIE.options,
          )
        }

        if (
          result.data.activeOrgId &&
          result.data.activeOrgId !== activeOrgId
        ) {
          setCookie(
            SPLITS_ACTIVE_ORG_COOKIE.name,
            result.data.activeOrgId,
            SPLITS_ACTIVE_ORG_COOKIE.options,
          )
        }

        if (result.data.activeOrgName) {
          toast.success(`Joined ${result.data.activeOrgName}`)
        }
      }

      let redirectPath = '/'
      if (nextPath) {
        // Enforce it's a relative path, otherwise a malicious user could hijack the flow
        // and direct users to an external site. nextPath has already been url decoded by
        // next's useSearchParams()
        if (nextPath.startsWith('/') && !nextPath.startsWith('//')) {
          redirectPath = nextPath
        }
      }

      navigate(redirectPath)
    }

    if (!attemptedVerification.current && verifyToken) {
      attemptedVerification.current = true
      submitVerifyRequest()
    }
  }, [
    verifyToken,
    appDispatch,
    serverPostRequest,
    setCookie,
    navigate,
    nextPath,
    cookies,
  ])

  return <LoadingIndicator />
}
