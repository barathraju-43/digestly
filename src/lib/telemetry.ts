import { randomUUID } from 'crypto'

import { env } from '@/lib/env'
import { formatError, logger } from '@/lib/logger'

type SentryConfig = {
  dsn: string
  host: string
  projectId: string
  protocol: string
}

type ExceptionContext = Record<string, unknown>

const sentryConfig = buildSentryConfig(env.SENTRY_DSN)

function buildSentryConfig(dsn?: string | null): SentryConfig | null {
  if (!dsn) {
    return null
  }

  try {
    const url = new URL(dsn)
    const projectId = url.pathname.replace('/', '')

    if (!projectId) {
      throw new Error('Missing project id in DSN.')
    }

    return {
      dsn,
      host: url.host,
      protocol: url.protocol,
      projectId
    }
  } catch (error) {
    logger.warn('Invalid Sentry DSN provided; telemetry disabled.', {
      error: formatError(error)
    })
    return null
  }
}

function buildStacktrace(stack?: string) {
  if (!stack) {
    return undefined
  }

  const lines = stack.split('\n').slice(1)
  const frames = lines
    .map((line) => line.trim())
    .map((line) => {
      const match = line.match(/^at (?:(.+?) )?\(?(.+?):(\d+):(\d+)\)?$/)

      if (!match) {
        return null
      }

      const [, functionName, file, lineNo, columnNo] = match
      return {
        filename: file,
        function: functionName ?? '<anonymous>',
        lineno: Number.parseInt(lineNo, 10),
        colno: Number.parseInt(columnNo, 10),
        in_app: true
      }
    })
    .filter((frame): frame is NonNullable<typeof frame> => Boolean(frame))

  if (frames.length === 0) {
    return undefined
  }

  // Sentry expects frames oldest first
  return {
    frames: frames.reverse()
  }
}

async function sendToSentry({
  error,
  context
}: {
  error: Error
  context?: ExceptionContext
}) {
  if (!sentryConfig) {
    return
  }

  try {
    const eventId = randomUUID()
    const sentAt = new Date().toISOString()
    const url = `${sentryConfig.protocol}//${sentryConfig.host}/api/${sentryConfig.projectId}/envelope/`

    const envelopeHeader = {
      event_id: eventId,
      sent_at: sentAt,
      sdk: {
        name: 'daily-digest-ai',
        version: '0.1.0'
      },
      dsn: sentryConfig.dsn
    }

    const itemHeader = {
      type: 'event'
    }

    const payload = {
      event_id: eventId,
      timestamp: sentAt,
      platform: 'node',
      level: 'error',
      logger: context?.logger?.toString() ?? 'default',
      message: error.message,
      exception: {
        values: [
          {
            type: error.name ?? 'Error',
            value: error.message,
            stacktrace: buildStacktrace(error.stack)
          }
        ]
      },
      tags: {
        environment: env.NODE_ENV
      },
      extra: {
        ...context,
        stack: error.stack
      }
    }

    const body = `${JSON.stringify(envelopeHeader)}\n${JSON.stringify(
      itemHeader
    )}\n${JSON.stringify(payload)}`

    await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-sentry-envelope'
      },
      body
    })
  } catch (sendError) {
    logger.warn('Failed to deliver exception to Sentry.', {
      error: formatError(sendError)
    })
  }
}

export async function captureException(
  error: unknown,
  context?: ExceptionContext
): Promise<void> {
  const normalizedError =
    error instanceof Error ? error : new Error(typeof error === 'string' ? error : 'Unknown error')

  logger.error('Exception captured', {
    ...context,
    error: formatError(normalizedError)
  })

  await sendToSentry({ error: normalizedError, context })
}

export function captureMessage(message: string, context?: ExceptionContext) {
  logger.info(message, context)
}
