import { Kysely, LogEvent, PostgresDialect } from 'kysely'
import { Pool } from 'pg'

import config from '../../lib/config'
import { logger } from '../../lib/logger'
import CamelCasePluginOverride from './camel_case'
import { DB } from './types'

export const pool = new Pool({
  connectionString: config.DATABASE_URL,
  max: config.DB_POOL_MAX,
  ssl: config.DATABASE_SSL ? { rejectUnauthorized: false } : undefined,
})

pool.on('error', (error) => {
  logger.error('postgres pool error', { error: error.message })
})

const SLOW_QUERY_MS = 1000

const logQuery = (event: LogEvent) => {
  const durationMs = Math.round(event.queryDurationMillis)
  if (event.level === 'error') {
    logger.error('postgres query failed', {
      durationMs,
      error: event.error instanceof Error ? event.error.message : String(event.error),
      sql: event.query.sql,
    })
    return
  }
  if (durationMs >= SLOW_QUERY_MS) {
    logger.warn('slow postgres query', { durationMs, sql: event.query.sql })
  } else {
    logger.debug('postgres query', { durationMs, sql: event.query.sql })
  }
}

export const graphqlDb = new Kysely<DB>({
  dialect: new PostgresDialect({ pool }),
  plugins: [new CamelCasePluginOverride()],
  log: logQuery,
})
