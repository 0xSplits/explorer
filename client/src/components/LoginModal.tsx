import React, { useCallback, useEffect, useState } from 'react'

import { startAuthentication } from '@simplewebauthn/browser'
import { PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/types'
import { usePathname, useSearchParams } from 'next/navigation'
import { useCookies } from 'react-cookie'
import { SubmitHandler, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import Group from '~/components/Group'
import Link from '~/components/Link'
import TextInput from '~/components/inputs/TextInput'
import Button from '~/components/ui/button'
import { Dialog, SplitsDialogContent } from '~/components/ui/dialog'
import {
  SPLITS_ACTIVE_ORG_COOKIE,
  SPLITS_AUTH_TOKEN_COOKIE,
} from '~/constants/cookies'
import { useAuth } from '~/context/authContext'
import { useAppDispatch } from '~/hooks/redux'
import { useServerRequests } from '~/hooks/useRequests'
import { authActions } from '~/store/authSlice'
import { isValidEmail } from '~/utils/authUser'
import { captureException } from '~/utils/errors'

type LoginForm = {
  email: string
}

class PasskeyError extends Error {
  originalError: unknown

  constructor(message: string, originalError: unknown) {
    super(message)
    this.originalError = originalError
  }
}

const isSplitsEmail = (emailAddress: string) => {
  return emailAddress.split('@')[1] === 'splits.org'
}

const LoginModal = (): JSX.Element => {
  const { serverPostRequest, serverGetRequest, isProcessing } =
    useServerRequests()

  const performDiscoverablePasskeyLogin = async (
    { useBrowserAutofill }: { useBrowserAutofill: boolean } = {
      useBrowserAutofill: false,
    },
  ) => {
    const optionsResponse = await serverGetRequest<{
      options: PublicKeyCredentialRequestOptionsJSON
    }>({
      path: '/api/auth/passkey-options-discoverable',
      params: {},
      onError: (e) => {
        if (e.response?.status === 429) {
          throw new PasskeyError(
            'Too many attempts. Please try again later.',
            e,
          )
        } else if (e.code === 'ERR_NETWORK') {
          throw new PasskeyError(
            'Unexpected server or network error. Please try again later.',
            e,
          )
        } else {
          throw new PasskeyError(
            'Failed to get passkey authentication options. Please try again later.',
            e,
          )
        }
      },
    })

    if (!optionsResponse) return

    const newAuthToken = optionsResponse.headers.authorization

    let authResp
    try {
      authResp = await startAuthentication(
        optionsResponse.data.options,
        useBrowserAutofill,
      )
    } catch (error) {
      if (error instanceof Error && error.name === 'NotAllowedError') {
        throw new PasskeyError(
          'Passkey authentication was cancelled or not allowed.',
          error,
        )
      }

      throw new PasskeyError('Authentication failed. Please try again.', error)
    }

    const activeOrgId = cookies[SPLITS_ACTIVE_ORG_COOKIE.name]

    const loginResult = await serverPostRequest<{
      activeOrgId: string
    }>({
      path: `/api/auth/passkey-verify-discoverable`,
      params: {
        authentication: JSON.stringify(authResp),
        activeOrgId,
        authToken: newAuthToken,
      },
    })

    if (!loginResult || loginResult.status !== 200) return

    appDispatch(authActions.setIsLoadingAuthUser(true))

    if (newAuthToken) {
      setCookie(
        SPLITS_AUTH_TOKEN_COOKIE.name,
        newAuthToken,
        SPLITS_AUTH_TOKEN_COOKIE.options,
      )
      setLoginModalState(false)
      if (
        loginResult.data.activeOrgId &&
        loginResult.data.activeOrgId !== activeOrgId
      ) {
        setCookie(
          SPLITS_ACTIVE_ORG_COOKIE.name,
          loginResult.data.activeOrgId,
          SPLITS_ACTIVE_ORG_COOKIE.options,
        )
      }
    }

    setLoginModalState(false)
  }

  const { loginModalState: isLoginModalOpen, setLoginModalState } = useAuth()

  const [isLoadingPasskey, setIsLoadingPasskey] = useState(false)

  const { control, reset, watch, handleSubmit } = useForm<LoginForm>({
    defaultValues: {
      email: '',
    },
  })
  const loginEmail = watch('email')
  const [loginRequestMessage, setLoginRequestMessage] = useState('')

  const appDispatch = useAppDispatch()
  const [cookies, setCookie] = useCookies([
    SPLITS_AUTH_TOKEN_COOKIE.name,
    SPLITS_ACTIVE_ORG_COOKIE.name,
  ])

  const pathname = usePathname()
  const searchParams = useSearchParams()

  useEffect(() => {
    if (!isLoginModalOpen) {
      reset({
        email: '',
      })
      setLoginRequestMessage('')
    }
  }, [isLoginModalOpen, reset])

  const onSubmit: SubmitHandler<LoginForm> = useCallback(
    async ({ email }) => {
      setLoginRequestMessage('')
      let sendEmail = false

      if (isSplitsEmail(email)) {
        const options = await serverGetRequest<{
          options: PublicKeyCredentialRequestOptionsJSON
        }>({
          path: '/api/auth/passkey-options',
          params: {
            email,
          },
        })

        if (options) {
          try {
            // Pass the options to the authenticator and wait for a response
            const attResp = await startAuthentication(options.data.options)

            const activeOrgId = cookies[SPLITS_ACTIVE_ORG_COOKIE.name]
            const verificationResponse = await serverPostRequest<{
              activeOrgId: string
            }>({
              path: `/api/auth/passkey-verify`,
              params: {
                authentication: JSON.stringify(attResp),
                email,
                activeOrgId,
              },
              successMessage: 'Successfully logged in',
            })

            if (verificationResponse) {
              appDispatch(authActions.setIsLoadingAuthUser(true))
              const newAuthToken = verificationResponse.headers.authorization

              if (newAuthToken) {
                setCookie(
                  SPLITS_AUTH_TOKEN_COOKIE.name,
                  newAuthToken,
                  SPLITS_AUTH_TOKEN_COOKIE.options,
                )
                setLoginModalState(false)
                if (
                  verificationResponse.data.activeOrgId &&
                  verificationResponse.data.activeOrgId !== activeOrgId
                ) {
                  setCookie(
                    SPLITS_ACTIVE_ORG_COOKIE.name,
                    verificationResponse.data.activeOrgId,
                    SPLITS_ACTIVE_ORG_COOKIE.options,
                  )
                }
              }
            }
          } catch (error) {
            // If there is an error during passkey auth, just fall back to sending the email
            sendEmail = true

            // User likely cancelled the registration
            if (error.toString().includes('NotAllowedError')) {
              sendEmail = true
            } else {
              // Capture exception but don't throw
              captureException(error)
            }
          }
        } else {
          sendEmail = true
        }
      } else {
        sendEmail = true
      }

      if (sendEmail) {
        const queryString = searchParams.toString().trim()
        const nextPath =
          queryString !== '' ? `${pathname}?${queryString}` : pathname

        const result = await serverPostRequest({
          path: '/api/auth/send_link',
          params: { email, nextPath },
        })
        if (result) {
          setLoginRequestMessage('Link sent! Check your email to login.')
        }
      }
    },
    [
      serverGetRequest,
      cookies,
      serverPostRequest,
      appDispatch,
      setCookie,
      setLoginModalState,
      searchParams,
      pathname,
    ],
  )

  return (
    <Dialog
      open={isLoginModalOpen}
      onOpenChange={(open) => setLoginModalState(open)}
    >
      <SplitsDialogContent
        id="signin"
        title={'Sign in or register'}
        footer={
          <span>
            By continuing, you agree to our{' '}
            <Link
              path="https://splits.org/terms/"
              newTab
              className="underline underline-offset-2"
            >
              Terms of Service
            </Link>
            .
          </span>
        }
      >
        <>
          <div className="text-left text-sm">
            Signing in with email lets you track activity for all your wallets
            across all the networks you care about. You can also name contracts,
            view earning statements, and turn on email alerts.
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="text-sm">
            <div className={'relative flex flex-col space-y-2'}>
              <Group label="Email address">
                <TextInput
                  control={control}
                  inputName={'email'}
                  placeholder={'e.g. name@example.com'}
                  validationFunc={(text) => {
                    if (!isValidEmail(text)) return 'Invalid email address'
                    return true
                  }}
                  autoFocus={true}
                  displayMessage={loginRequestMessage}
                  inputType={'email'}
                  autoComplete={'email webauthn'}
                />
              </Group>
              <div>
                <Button
                  fullWidth={true}
                  isDisabled={isProcessing || !isValidEmail(loginEmail)}
                  isLoading={isProcessing}
                  type="submit"
                >
                  Continue with email
                </Button>

                <div className="inline-flex w-full items-center justify-center">
                  <hr className="my-8 h-px w-full border-0 bg-gray-300 dark:bg-gray-500" />
                  <span className="text-heading absolute left-1/2 -translate-x-1/2 bg-white px-3 font-medium dark:bg-gray-900 md:dark:bg-black">
                    or
                  </span>
                </div>

                <Button
                  type="button"
                  fullWidth={true}
                  variant="secondary"
                  isLoading={isLoadingPasskey}
                  isDisabled={isLoadingPasskey}
                  onClick={async () => {
                    try {
                      setIsLoadingPasskey(true)
                      await performDiscoverablePasskeyLogin()
                    } catch (error) {
                      toast.message('Passkey Login Failed', {
                        description:
                          error instanceof PasskeyError
                            ? error.message
                            : 'An unknown error occurred.',
                      })
                    } finally {
                      setIsLoadingPasskey(false)
                    }
                  }}
                >
                  Continue with passkey
                </Button>

                <>
                  <p className="mt-4 text-sm text-gray-600">
                    By continuing, you agree to our{' '}
                    <Link
                      path="https://splits.org/terms/"
                      newTab
                      className="underline underline-offset-2"
                    >
                      Terms of Service
                    </Link>
                    .
                  </p>
                </>
              </div>
            </div>
          </form>
        </>
      </SplitsDialogContent>
    </Dialog>
  )
}

export default LoginModal
