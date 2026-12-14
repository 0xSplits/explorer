import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'

import { ApolloServer } from '@apollo/server'
import { ApolloServerPluginDrainHttpServer } from '@apollo/server/plugin/drainHttpServer'
import { expressMiddleware } from '@as-integrations/express4'
import cors from 'cors'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import { sql } from 'kysely'

import { getApolloServerContext } from './graphql'
import { graphqlDb, pool } from './graphql/db/database'
import resolvers from './graphql/resolvers'
import config from './lib/config'
import { depthLimitRule } from './lib/depth_limit'
import { logger } from './lib/logger'

const typeDefs = fs.readFileSync(
  path.resolve(__dirname, 'graphql', 'schema.graphql'),
  'utf8',
)

const main = async () => {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', config.TRUST_PROXY)

  const httpServer = http.createServer(app)

  const apolloServer = new ApolloServer({
    typeDefs,
    resolvers,
    introspection: true,
    validationRules: [depthLimitRule(config.MAX_QUERY_DEPTH)],
    stopOnTerminationSignals: false,
    plugins: [ApolloServerPluginDrainHttpServer({ httpServer })],
  })
  await apolloServer.start()

  app.get('/health', async (_req, res) => {
    try {
      await sql`select 1`.execute(graphqlDb)
      res.json({ status: 'ok' })
    } catch (error) {
      logger.error('health check failed', {
        error: error instanceof Error ? error.message : String(error),
      })
      res.status(503).json({ status: 'error', error: 'database unreachable' })
    }
  })

  const corsOrigin = config.CORS_ORIGINS.includes('*')
    ? '*'
    : config.CORS_ORIGINS

  const graphqlMiddleware: express.RequestHandler[] = [
    cors<cors.CorsRequest>({ origin: corsOrigin }),
  ]
  if (config.RATE_LIMIT_PER_MINUTE > 0) {
    graphqlMiddleware.push(
      rateLimit({
        windowMs: 60 * 1000,
        limit: config.RATE_LIMIT_PER_MINUTE,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
      }),
    )
  }
  graphqlMiddleware.push(
    express.json(),
    expressMiddleware(apolloServer, { context: getApolloServerContext }),
  )
  app.use('/graphql', ...graphqlMiddleware)

  await new Promise<void>((resolve) =>
    httpServer.listen({ port: config.PORT }, resolve),
  )
  logger.info('server listening', {
    port: config.PORT,
    graphql: '/graphql',
    health: '/health',
  })

  let shuttingDown = false
  const shutdown = async (signal: string) => {
    if (shuttingDown) return
    shuttingDown = true
    logger.info('shutting down', { signal })
    try {
      await apolloServer.stop()
      await pool.end()
      process.exit(0)
    } catch (error) {
      logger.error('shutdown failed', {
        error: error instanceof Error ? error.message : String(error),
      })
      process.exit(1)
    }
  }
  process.on('SIGTERM', () => void shutdown('SIGTERM'))
  process.on('SIGINT', () => void shutdown('SIGINT'))
}

main().catch((error) => {
  logger.error('server failed to start', {
    error: error instanceof Error ? error.message : String(error),
  })
  process.exit(1)
})
