// Runtime configuration, read once from the environment. See .env.example.

const readInt = (name: string, fallback: number): number => {
  const raw = process.env[name]
  if (raw === undefined || raw === '') return fallback
  const value = Number(raw)
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${name} must be a non-negative integer, got "${raw}"`)
  }
  return value
}

const readBool = (name: string, fallback: boolean): boolean => {
  const raw = process.env[name]
  if (raw === undefined || raw === '') return fallback
  if (['1', 'true', 'yes'].includes(raw.toLowerCase())) return true
  if (['0', 'false', 'no'].includes(raw.toLowerCase())) return false
  throw new Error(`${name} must be true or false, got "${raw}"`)
}

const readList = (name: string, fallback: string[]): string[] => {
  const raw = process.env[name]
  if (raw === undefined || raw.trim() === '') return fallback
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) {
  throw new Error('DATABASE_URL is required')
}

const config = {
  DATABASE_URL: databaseUrl,
  // TLS to Postgres. Certificates are not verified, which matches managed
  // Postgres hosts that use their own CA.
  DATABASE_SSL: readBool('DATABASE_SSL', false),
  DB_POOL_MAX: readInt('DB_POOL_MAX', 20),
  PORT: readInt('PORT', 8080),
  // "*" allows every origin.
  CORS_ORIGINS: readList('CORS_ORIGINS', ['*']),
  // Requests per minute per client IP on /graphql. 0 turns the limit off.
  RATE_LIMIT_PER_MINUTE: readInt('RATE_LIMIT_PER_MINUTE', 300),
  // Set when the server runs behind a proxy or load balancer, so the rate
  // limit sees the client IP instead of the proxy's.
  TRUST_PROXY: readInt('TRUST_PROXY', 0),
  // Deepest field nesting a query may have. The Explorer's deepest query is 9.
  MAX_QUERY_DEPTH: readInt('MAX_QUERY_DEPTH', 12),
  LOG_LEVEL: process.env.LOG_LEVEL ?? 'info',
}

export default config
