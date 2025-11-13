import { env } from '@/lib/env'

type LogLevel = 'debug' | 'info' | 'warn' | 'error'

type LogFields = Record<string, unknown>

const LEVEL_WEIGHTS: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40
}

const levelThreshold =
  LEVEL_WEIGHTS[(env.LOG_LEVEL as LogLevel | undefined) ?? 'info'] ?? LEVEL_WEIGHTS.info

function shouldLog(level: LogLevel) {
  return LEVEL_WEIGHTS[level] >= levelThreshold
}

function serializeError(error: unknown) {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack
    }
  }

  if (typeof error === 'object' && error !== null) {
    return error
  }

  return { message: String(error) }
}

function log(level: LogLevel, message: string, fields: LogFields = {}) {
  if (!shouldLog(level)) {
    return
  }

  const timestamp = new Date().toISOString()
  const entry: Record<string, unknown> = {
    timestamp,
    level,
    message
  }

  for (const [key, value] of Object.entries(fields)) {
    if (value instanceof Error) {
      entry[key] = serializeError(value)
    } else {
      entry[key] = value
    }
  }

  const output = JSON.stringify(entry)

  if (level === 'error') {
    console.error(output)
  } else if (level === 'warn') {
    console.warn(output)
  } else {
    console.log(output)
  }
}

export const logger = {
  debug(message: string, fields?: LogFields) {
    log('debug', message, fields)
  },
  info(message: string, fields?: LogFields) {
    log('info', message, fields)
  },
  warn(message: string, fields?: LogFields) {
    log('warn', message, fields)
  },
  error(message: string, fields?: LogFields) {
    log('error', message, fields)
  }
}

export function formatError(error: unknown) {
  return serializeError(error)
}
