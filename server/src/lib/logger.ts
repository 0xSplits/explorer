// Minimal leveled logger: one JSON object per line on stdout/stderr.

import config from './config'

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 } as const
type Level = keyof typeof LEVELS

const threshold =
  LEVELS[(config.LOG_LEVEL as Level) in LEVELS ? (config.LOG_LEVEL as Level) : 'info']

const write = (level: Level, message: string, fields?: Record<string, unknown>) => {
  if (LEVELS[level] < threshold) return
  const line = JSON.stringify({
    time: new Date().toISOString(),
    level,
    message,
    ...fields,
  })
  if (level === 'error' || level === 'warn') process.stderr.write(line + '\n')
  else process.stdout.write(line + '\n')
}

export const logger = {
  debug: (message: string, fields?: Record<string, unknown>) =>
    write('debug', message, fields),
  info: (message: string, fields?: Record<string, unknown>) =>
    write('info', message, fields),
  warn: (message: string, fields?: Record<string, unknown>) =>
    write('warn', message, fields),
  error: (message: string, fields?: Record<string, unknown>) =>
    write('error', message, fields),
}
