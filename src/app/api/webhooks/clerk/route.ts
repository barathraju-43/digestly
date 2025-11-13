import type { WebhookEvent } from '@clerk/nextjs/server'
import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { Webhook, type WebhookRequiredHeaders } from 'svix'

import { prisma } from '@/lib/db'
import { AppError, handleError } from '@/lib/errors'
import { generateDefaultForwardingHandle } from '@/lib/forwarding'

async function getSvixHeaders(): Promise<WebhookRequiredHeaders> {
  const headerList = await headers()

  const svixId = headerList.get('svix-id')
  const svixTimestamp = headerList.get('svix-timestamp')
  const svixSignature = headerList.get('svix-signature')

  if (!svixId || !svixTimestamp || !svixSignature) {
    throw new AppError('Missing Svix webhook headers.', 400, 'WEBHOOK_HEADERS_MISSING')
  }

  return {
    'svix-id': svixId,
    'svix-timestamp': svixTimestamp,
    'svix-signature': svixSignature
  }
}

function getWebhookSecret() {
  const secret = process.env.CLERK_WEBHOOK_SECRET
  if (!secret) {
    throw new AppError(
      'Missing CLERK_WEBHOOK_SECRET environment variable.',
      500,
      'WEBHOOK_SECRET_MISSING'
    )
  }
  return secret
}

async function upsertUserSettings(userId: string) {
  await prisma.userSetting.upsert({
    where: { userId },
    create: {
      userId,
      forwardingHandle: generateDefaultForwardingHandle(userId)
    },
    update: {}
  })
}

async function deleteUserData(userId: string) {
  await prisma.digest.deleteMany({ where: { userId } })
  await prisma.contentItem.deleteMany({ where: { userId } })
  await prisma.userSetting.deleteMany({ where: { userId } })
}

export async function POST(req: NextRequest) {
  try {
    const payload = await req.text()
    const webhookSecret = getWebhookSecret()
    const svixHeaders = await getSvixHeaders()

    const webhook = new Webhook(webhookSecret)
    const event = webhook.verify(payload, svixHeaders) as WebhookEvent

    switch (event.type) {
      case 'user.created':
      case 'user.updated': {
        const userId = event.data.id
        if (userId) {
          await upsertUserSettings(userId)
        }
        break
      }
      case 'user.deleted': {
        const userId = event.data.id
        if (userId) {
          await deleteUserData(userId)
        }
        break
      }
      default:
        break
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    const appError = handleError(error)
    return NextResponse.json(
      { error: appError.message, code: appError.code },
      { status: appError.statusCode }
    )
  }
}
