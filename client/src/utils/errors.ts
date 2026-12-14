import * as Sentry from '@sentry/nextjs'
import { AxiosError, isAxiosError } from 'axios'
import { UserRejectedRequestError } from 'viem'

export const setSentryTag = (
  id: string,
  value: Parameters<typeof Sentry.setTag>[1],
): void => {
  Sentry.setTag(id, value)
}

export const addSentryBreadcrumb = (message: string) => {
  Sentry.addBreadcrumb({
    level: 'info',
    message,
  })
}

type JsonRpcError = {
  code?: number
  message?: string
  stack?: string
  data?: {
    code?: number
    message?: string
  }
}

const ERROR_SNIPPETS_TO_IGNORE = [
  'user denied transaction signature',
  'user rejected the transaction',
  'user rejected the request',
]

export const COINBASE_REJECTION_MESSAGES = [
  'accounts received is empty',
  'user denied account authorization',
]

const shouldFilterError = (err: Error | JsonRpcError) => {
  if (
    ERROR_SNIPPETS_TO_IGNORE.some((snippet) =>
      err.message?.toLowerCase().includes(snippet),
    )
  ) {
    return true
  }

  return false
}

export const captureException = (err: unknown): void => {
  addSentryBreadcrumb('custom capture exception')

  if (process.env.APP_ENV === 'development') {
    // eslint-disable-next-line no-console
    console.error(err)
  }

  // Don't need to capture these
  if (err instanceof UserRejectedRequestError) return

  if (err instanceof Error) {
    if (shouldFilterError(err)) return

    Sentry.captureException(err)
    return
  }

  addSentryBreadcrumb('rpc error')
  const rpcErr = err as JsonRpcError
  if (shouldFilterError(rpcErr)) return

  if (rpcErr?.data?.message) {
    Sentry.captureException(rpcErr.data.message, {
      extra: rpcErr,
    })
    return
  }
  if (rpcErr?.message) {
    Sentry.captureException(rpcErr.message, {
      extra: rpcErr,
    })
    return
  }
  Sentry.captureException(err)
}

export const captureMessage = (message: string): void => {
  Sentry.captureMessage(message)
  if (process.env.APP_ENV === 'development') {
    // eslint-disable-next-line no-console
    console.warn(message)
  }
}

if (!process.env.SENTRY_DSN) {
  // eslint-disable-next-line no-console
  console.error('Sentry DSN not defined')
}

const handleSentryBeforeSend = (
  event: Sentry.ErrorEvent,
  hint: Sentry.EventHint,
) => {
  addAxiosContextRecursive(event, hint?.originalException)
  return event
}

const addAxiosContextRecursive = (event: Sentry.ErrorEvent, error: unknown) => {
  if (isAxiosError(error)) {
    addAxiosContext(event, error)
  } else if (error instanceof Error && error.cause) {
    addAxiosContextRecursive(event, error.cause)
  }
}

const addAxiosContext = (event: Sentry.ErrorEvent, error: AxiosError) => {
  if (error.response) {
    const contexts = { ...event.contexts }
    contexts.Axios = { Response: error.response }
    event.contexts = contexts
  }
}

export const initSentry = ({
  errorTrackingEnabled,
  tracingEnabled,
}: {
  errorTrackingEnabled: boolean
  tracingEnabled: boolean
}) => {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.APP_ENV,
    sampleRate: errorTrackingEnabled ? 1.0 : 0.0,
    tracesSampleRate: tracingEnabled ? 0.1 : 0.0,
    beforeSend: handleSentryBeforeSend,
    // Sentry 11 collects IPs, cookies, headers and bodies unless told not to.
    // This keeps the v10 defaults the app shipped with.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: {
        request: { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] },
        response: { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] },
      },
      httpBodies: [],
      urlQueryParams: { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] },
      genAI: { inputs: false, outputs: false },
      databaseQueryData: false,
      queues: false,
      graphQL: { document: false, variables: false },
    },
  })
}
