import { NextResponse, type NextRequest } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { z } from 'zod'

import { prisma } from '@/lib/db'
import { ensureForwardingHandle } from '@/lib/forwarding-handle'

const updateSchema = z.object({
  digestTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Digest time must be HH:MM in 24h format.'),
  timezone: z.string().min(1, 'Timezone is required.'),
  maxItemsPerDigest: z
    .number()
    .int()
    .min(5, 'Minimum 5 items per digest.')
    .max(20, 'Maximum 20 items per digest.'),
  emailEnabled: z.boolean()
})

export async function GET() {
  const { userId } = await auth()

  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const settings = await prisma.userSetting.findUnique({
    where: { userId }
  })

  const forwardingHandle = await ensureForwardingHandle(userId)

  return NextResponse.json({
    userId,
    digestTime: settings?.digestTime ?? '18:00',
    timezone: settings?.timezone ?? 'UTC',
    maxItemsPerDigest: settings?.maxItemsPerDigest ?? 10,
    emailEnabled: settings?.emailEnabled ?? true,
    forwardingHandle
  })
}

export async function PUT(req: NextRequest) {
  const { userId } = await auth()

  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const payload = await req.json().catch(() => null)

  const parsed = updateSchema.safeParse(payload)

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Invalid request body',
        details: parsed.error.flatten()
      },
      { status: 400 }
    )
  }

  const { digestTime, timezone, maxItemsPerDigest, emailEnabled } = parsed.data

  const updated = await prisma.userSetting.upsert({
    where: { userId },
    update: {
      digestTime,
      timezone,
      maxItemsPerDigest,
      emailEnabled
    },
    create: {
      userId,
      digestTime,
      timezone,
      maxItemsPerDigest,
      emailEnabled
    }
  })

  return NextResponse.json(updated)
}
