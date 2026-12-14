// Filter lists match path words such as amplitude, analytics, track and collect. EasyPrivacy, EasyList and the uBlock privacy list do not match "hub".
const AMPLITUDE_PROXY_PATH = '/hub'

// The trailing slash is required. With trailingSlash on, Next.js redirects a path that has none before the middleware runs.
export const AMPLITUDE_EVENTS_PATH = `${AMPLITUDE_PROXY_PATH}/in/`
// The SDK appends "/<api key>" to this path, so the path has no trailing slash.
export const AMPLITUDE_REMOTE_CONFIG_PATH = `${AMPLITUDE_PROXY_PATH}/cfg`
