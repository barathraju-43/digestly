import { Prisma } from '@prisma/client'

import { prisma } from '@/lib/db'
import { generateDefaultForwardingHandle } from '@/lib/forwarding'
import { logger } from '@/lib/logger'

function isUniqueConstraintError(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  )
}

export async function ensureForwardingHandle(userId: string) {
  const existing = await prisma.userSetting.findUnique({
    where: { userId },
    select: { forwardingHandle: true }
  })

  if (existing?.forwardingHandle) {
    return existing.forwardingHandle
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = generateDefaultForwardingHandle(
      `${userId}-${attempt}`
    )
    try {
      const updated = await prisma.userSetting.update({
        where: { userId },
        data: { forwardingHandle: candidate }
      })
      return updated.forwardingHandle!
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        continue
      }
      logger.warn('Failed to assign forwarding handle.', {
        userId,
        error
      })
      throw error
    }
  }

  throw new Error('Unable to assign forwarding handle after multiple attempts.')
}
