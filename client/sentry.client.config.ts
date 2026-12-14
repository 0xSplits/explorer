import { initSentry } from '~/utils/errors'

const sentryErrorTrackingEnabled = process.env.APP_ENV !== 'development'
const sentryTracingEnabled = process.env.APP_ENV !== 'development'

initSentry({
  errorTrackingEnabled: sentryErrorTrackingEnabled,
  tracingEnabled: sentryTracingEnabled,
})
