import * as amplitude from '@amplitude/analytics-browser'

import {
  AMPLITUDE_EVENTS_PATH,
  AMPLITUDE_REMOTE_CONFIG_PATH,
} from '~/constants/amplitudeProxy'

type UserProperties = {
  [key: string]: string | boolean | number | string[] | number[]
}

type TrackingData =
  string | boolean | number | undefined | string[] | boolean[] | number[]

export type TrackingProperties = {
  [key: string]:
    | TrackingData
    | {
        [key: string]: TrackingData
      }
}

let isEnabled = false

// Input a person produces within moments of landing and a headless crawler
// never does. Amplitude is initialized on the first of these so crawlers do not
// become tracked users, while visitors who never connect a wallet still do.
const INTERACTION_EVENTS = [
  'pointermove',
  'pointerdown',
  'keydown',
  'wheel',
  'touchstart',
]

export const initTracking = (): void => {
  if (process.env.APP_ENV === 'development') {
    // Have amplitude disabled locally by default
    return
  }

  if (navigator.webdriver) return
  if (isEnabled) return

  let amplitudeKey = ''
  if (process.env.APP_ENV === 'production') {
    amplitudeKey = ''
  }

  const init = () => {
    INTERACTION_EVENTS.forEach((event) =>
      window.removeEventListener(event, init),
    )
    // Disable autocapture here to cut down on events/tracked users
    amplitude.init(amplitudeKey, {
      autocapture: false,
      // Ad blockers drop requests to Amplitude's hosts, so the SDK sends them to this app, where middleware.ts forwards them.
      serverUrl: `${window.location.origin}${AMPLITUDE_EVENTS_PATH}`,
      remoteConfig: {
        serverUrl: `${window.location.origin}${AMPLITUDE_REMOTE_CONFIG_PATH}`,
      },
    })
  }
  INTERACTION_EVENTS.forEach((event) =>
    window.addEventListener(event, init, { passive: true }),
  )

  // The SDK queues track/identify calls made before init and sends them once
  // it runs, so the landing pageview is not lost.
  isEnabled = true
}

export const setTrackingUserProperties = (properties: UserProperties): void => {
  if (!isEnabled) return

  const identify = new amplitude.Identify()
  Object.keys(properties).forEach((key) => {
    identify.set(key, properties[key])
  })
  amplitude.identify(identify)

  if ('userId' in properties && properties.userId)
    setTrackingId(properties.userId as string)
}

const setTrackingId = (id: string): void => {
  if (!isEnabled) return

  if (id === 'undefined') amplitude.setUserId(undefined)
  else amplitude.setUserId(id)
}

export const sendTrackingData = (
  eventType: string,
  eventProperties?: TrackingProperties,
): void => {
  if (!isEnabled) return
  amplitude.track(eventType, eventProperties)
}

export const isSplitsEmail = (email: string) => {
  return email.endsWith('@splits.org')
}
