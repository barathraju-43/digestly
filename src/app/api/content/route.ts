import { NextResponse, type NextRequest } from 'next/server'
import { auth as clerkAuth } from '@clerk/nextjs/server'

import { prisma } from '@/lib/db'
import { enforceRateLimit } from '@/lib/rate-limit'
import { AppError, handleError } from '@/lib/errors'
import { logger } from '@/lib/logger'
import { captureException } from '@/lib/telemetry'

const CONTENT_READ_RATE_LIMIT = {
  limit: 60,
  windowMs: 60 * 1000 // 60 reads per user per minute
}

const CONTENT_MUTATION_RATE_LIMIT = {
  limit: 30,
  windowMs: 60 * 1000 // 30 mutations per user per minute
}

export async function GET() {
  const { userId } = await clerkAuth()

  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    enforceRateLimit({
      key: `content:get:${userId}`,
      limit: CONTENT_READ_RATE_LIMIT.limit,
      windowMs: CONTENT_READ_RATE_LIMIT.windowMs
    })

    const items = await prisma.contentItem.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    })

    logger.info('Content items fetched.', {
      userId,
      count: items.length
    })

    return NextResponse.json(items)
  } catch (error) {
    const appError = handleError(error)

    if (appError.statusCode >= 500) {
      await captureException(error, {
        userId,
        logger: 'api:content:get'
      })
    } else {
      logger.warn('Failed to fetch content items.', {
        userId,
        error: appError.message,
        statusCode: appError.statusCode
      })
    }

    return NextResponse.json(
      { error: appError.message, code: appError.code },
      { status: appError.statusCode }
    )
  }
}

export async function DELETE(req: NextRequest) {
  const { userId } = await clerkAuth()

  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    enforceRateLimit({
      key: `content:delete:${userId}`,
      limit: CONTENT_MUTATION_RATE_LIMIT.limit,
      windowMs: CONTENT_MUTATION_RATE_LIMIT.windowMs
    })

    const { id } = await req.json()

    if (!id) {
      throw new AppError('Missing id', 400, 'CONTENT_ID_MISSING')
    }

    await prisma.contentItem.deleteMany({
      where: { id, userId }
    })

    logger.info('Content item deleted.', {
      userId,
      contentId: id
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    const appError = handleError(error)

    if (appError.statusCode >= 500) {
      await captureException(error, {
        userId,
        logger: 'api:content:delete'
      })
    } else {
      logger.warn('Failed to delete content item.', {
        userId,
        error: appError.message,
        statusCode: appError.statusCode
      })
    }

    return NextResponse.json(
      { error: appError.message, code: appError.code },
      { status: appError.statusCode }
    )
  }
}
