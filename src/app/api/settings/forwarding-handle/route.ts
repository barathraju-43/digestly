import { NextResponse, type NextRequest } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { z } from 'zod'

import { prisma } from '@/lib/db'
import {
  isForwardingHandleReserved,
  isValidForwardingHandle,
  normalizeForwardingHandle
} from '@/lib/forwarding'
import { AppError, handleError } from '@/lib/errors'

const handleSchema = z.object({
  forwardingHandle: z
    .string()
    .min(3, 'Handle must be at least 3 characters.')
    .max(32, 'Handle cannot exceed 32 characters.')
})

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth()

    if (!userId) {
      throw new AppError('Unauthorized', 401, 'UNAUTHORIZED')
    }

    const payload = await req.json().catch(() => null)
    const parsed = handleSchema.safeParse(payload)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid handle', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const normalized = normalizeForwardingHandle(parsed.data.forwardingHandle)

    if (!isValidForwardingHandle(normalized)) {
      return NextResponse.json(
        { error: 'Handle can contain lowercase letters, numbers, or hyphens.' },
        { status: 400 }
      )
    }

    if (isForwardingHandleReserved(normalized)) {
      return NextResponse.json(
        { error: 'This handle is reserved. Please choose another one.' },
        { status: 409 }
      )
    }

    const existing = await prisma.userSetting.findFirst({
      where: {
        forwardingHandle: normalized,
        NOT: { userId }
      }
    })

    if (existing) {
      return NextResponse.json(
        { error: 'Handle already taken. Try something else.' },
        { status: 409 }
      )
    }

    const updated = await prisma.userSetting.upsert({
      where: { userId },
      update: { forwardingHandle: normalized },
      create: {
        userId,
        forwardingHandle: normalized
      }
    })

    return NextResponse.json({
      forwardingHandle: updated.forwardingHandle
    })
  } catch (error) {
    const appError = handleError(error)
    return NextResponse.json(
      { error: appError.message, code: appError.code },
      { status: appError.statusCode }
    )
  }
}
