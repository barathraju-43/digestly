import { type NextRequest, NextResponse } from 'next/server'

import { inngest } from '@/lib/inngest'
import { prisma } from '@/lib/db'
import { AppError, handleError } from '@/lib/errors'
import {
  getForwardingDomain,
  normalizeForwardingHandle
} from '@/lib/forwarding'
import { env } from '@/lib/env'
import { enforceRateLimit } from '@/lib/rate-limit'
import { Resend } from 'resend'
import { Webhook, WebhookVerificationError } from 'svix'
import { logger } from '@/lib/logger'
import { captureException } from '@/lib/telemetry'

type ResendInboundPayload = {
  to?: string | string[]
  from?: string
  subject?: string
  text?: string
  html?: string
  data?: {
    to?: Array<
      | string
      | {
          email: string
          name?: string | null
        }
    >
    from?: { email: string }
    subject?: string | null
    text?: string | null
    html?: string | null
    stripped_text?: string | null
    stripped_html?: string | null
    raw_html?: string | null
    raw_text?: string | null
    email_id?: string
  }
}

const urlRegex = /(https?:\/\/[^\s]+)/i
const MAX_PAYLOAD_BYTES = 256 * 1024 // 256KB cap for inbound payloads
const EMAIL_RATE_LIMIT = {
  limit: 30,
  windowMs: 5 * 60 * 1000 // 30 requests per 5 minutes per user
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function normalizeRecipient(payload: ResendInboundPayload) {
  if (payload.to) {
    return Array.isArray(payload.to) ? payload.to[0] : payload.to
  }

  const nested = payload.data?.to
  if (nested && nested.length > 0) {
    const first = nested[0]
    if (typeof first === 'string') {
      return first
    }
    if (first?.email) {
      return first.email
    }
  }

  throw new AppError('Missing recipient in inbound payload.', 400, 'RECIPIENT_MISSING')
}

function extractLocalPart(toField: string) {
  const domain = getForwardingDomain()
  const normalized = toField.trim()
  const angleStart = normalized.lastIndexOf('<')
  const angleEnd = normalized.lastIndexOf('>')
  const candidate =
    angleStart !== -1 && angleEnd !== -1 && angleEnd > angleStart
      ? normalized.slice(angleStart + 1, angleEnd)
      : normalized

  const cleaned = candidate.split(',')[0].trim()

  const regex = new RegExp(`([^@\\s]+)@${escapeRegex(domain)}$`, 'i')
  const match = cleaned.match(regex)

  if (!match) {
    throw new AppError(
      `Invalid forwarding address (got ${cleaned}, expected @${domain}).`,
      400,
      'FORWARDING_INVALID'
    )
  }

  return match[1]
}

async function resolveUserSetting(localPart: string) {
  const normalizedHandle = normalizeForwardingHandle(localPart)

  const byHandle = await prisma.userSetting.findUnique({
    where: { forwardingHandle: normalizedHandle }
  })

  if (byHandle) {
    return byHandle
  }

  const byUserId = await prisma.userSetting.findUnique({
    where: { userId: localPart }
  })

  if (byUserId) {
    return byUserId
  }

  throw new AppError('User not found for forwarding address.', 404, 'USER_NOT_FOUND')
}

function extractUrl(body: string) {
  const match = body.match(urlRegex)
  return match?.[0]
}

function getSvixHeaders(req: NextRequest) {
  const id = req.headers.get('svix-id')
  const timestamp = req.headers.get('svix-timestamp')
  const signature = req.headers.get('svix-signature')

  if (!id || !timestamp || !signature) {
    throw new AppError(
      'Missing Resend webhook signature headers.',
      400,
      'RESEND_SIGNATURE_HEADERS_MISSING'
    )
  }

  return {
    'svix-id': id,
    'svix-timestamp': timestamp,
    'svix-signature': signature
  }
}

export async function POST(req: NextRequest) {
  let userId: string | undefined
  let emailId: string | undefined
  let urlAttempted: string | undefined

  try {
    const rawBody = await req.text()

    if (!rawBody) {
      throw new AppError('Received empty Resend payload.', 400, 'RESEND_PAYLOAD_EMPTY')
    }

    const payloadSize = Buffer.byteLength(rawBody, 'utf8')

    if (payloadSize > MAX_PAYLOAD_BYTES) {
      throw new AppError(
        'Resend payload exceeds the allowed size.',
        413,
        'RESEND_PAYLOAD_TOO_LARGE'
      )
    }

    let payload: ResendInboundPayload

    try {
      const headers = getSvixHeaders(req)
      const webhook = new Webhook(env.RESEND_INBOUND_SECRET)
      payload = webhook.verify(rawBody, headers) as ResendInboundPayload
    } catch (error) {
      if (error instanceof WebhookVerificationError) {
        throw new AppError('Invalid Resend webhook signature.', 401, 'RESEND_SIGNATURE_INVALID')
      }
      throw error
    }

    const recipient = normalizeRecipient(payload)
    const localPart = extractLocalPart(recipient)
    emailId = payload.data?.email_id ?? undefined

    const userSetting = await resolveUserSetting(localPart)
    userId = userSetting.userId

    enforceRateLimit({
      key: `email-ingest:${userId}`,
      limit: EMAIL_RATE_LIMIT.limit,
      windowMs: EMAIL_RATE_LIMIT.windowMs
    })

    const body = payload.text ?? payload.html ?? ''
    const nestedBody =
      payload.data?.text ??
      payload.data?.html ??
      payload.data?.stripped_text ??
      payload.data?.stripped_html ??
      payload.data?.raw_text ??
      payload.data?.raw_html ??
      ''
    let content = body || nestedBody

    if (!content) {
      const emailId = payload.data?.email_id

      if (!emailId) {
        throw new AppError(
          'No email body provided in webhook payload.',
          400,
          'EMAIL_BODY_MISSING'
        )
      }

      if (!env.RESEND_API_KEY) {
        throw new AppError(
          'RESEND_API_KEY is required to fetch stored email content.',
          500,
          'RESEND_API_KEY_MISSING'
        )
      }

      try {
        const resend = new Resend(env.RESEND_API_KEY)
        const { data: storedEmail } = await resend.emails.receiving.get(emailId)

        if (!storedEmail) {
          throw new AppError(
            'Failed to fetch email content from Resend.',
            502,
            'EMAIL_FETCH_FAILED'
          )
        }

        content =
          storedEmail.text ??
          storedEmail.html ??
          (typeof storedEmail.headers?.['x-text-strip'] === 'string'
            ? (storedEmail.headers['x-text-strip'] as string)
            : '')
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unknown Resend error'
        throw new AppError(
          `Unable to retrieve email content from Resend: ${message}`,
          502,
          'EMAIL_FETCH_FAILED'
        )
      }
    }

    const extractedUrl = extractUrl(content)
    urlAttempted = extractedUrl

    if (!extractedUrl) {
      throw new AppError('No URL found in email body.', 400, 'URL_NOT_FOUND')
    }

    const contentItem = await prisma.contentItem.upsert({
      where: {
        userId_url: {
          userId,
          url: extractedUrl
        }
      },
      create: {
        userId,
        url: extractedUrl,
        status: 'pending',
        source: 'email'
      },
      update: {
        status: 'pending'
      }
    })

    try {
      await inngest.send({
        name: 'content/process',
        data: { contentId: contentItem.id, userId }
      })
    } catch (jobError) {
      logger.error('Failed to enqueue content job.', {
        error: jobError,
        contentId: contentItem.id,
        userId
      })
    }

    logger.info('Email ingestion succeeded.', {
      userId,
      contentId: contentItem.id,
      url: extractedUrl,
      emailId: payload.data?.email_id ?? null
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    const appError = handleError(error)

    const context = {
      userId,
      emailId,
      attemptedUrl: urlAttempted,
      statusCode: appError.statusCode,
      code: appError.code
    }

    if (appError.statusCode >= 500) {
      await captureException(error, {
        ...context,
        logger: 'api:ingest-email'
      })
    } else {
      logger.warn('Email ingestion failed.', {
        ...context,
        error: appError.message
      })
    }

    return NextResponse.json(
      { error: appError.message, code: appError.code },
      { status: appError.statusCode }
    )
  }
}
