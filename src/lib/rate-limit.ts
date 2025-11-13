import { AppError } from '@/lib/errors'

type RateLimitEntry = {
  count: number
  expiresAt: number
}

type RateLimitOptions = {
  key: string
  windowMs: number
  limit: number
}

type RateLimitResult = {
  remaining: number
  resetAt: number
}

const globalScope = globalThis as unknown as {
  __rateLimitStore__?: Map<string, RateLimitEntry>
}

const store =
  globalScope.__rateLimitStore__ ??
  new Map<string, RateLimitEntry>()

if (!globalScope.__rateLimitStore__) {
  globalScope.__rateLimitStore__ = store
}

export function enforceRateLimit(options: RateLimitOptions): RateLimitResult {
  const { key, windowMs, limit } = options

  if (!Number.isFinite(windowMs) || windowMs <= 0) {
    throw new AppError('Invalid rate limiter window.', 500, 'RATE_LIMIT_INVALID_WINDOW')
  }

  if (!Number.isFinite(limit) || limit <= 0) {
    throw new AppError('Invalid rate limiter limit.', 500, 'RATE_LIMIT_INVALID_LIMIT')
  }

  const now = Date.now()
  const entry = store.get(key)

  if (!entry || entry.expiresAt <= now) {
    const expiresAt = now + windowMs
    store.set(key, { count: 1, expiresAt })
    return {
      remaining: limit - 1,
      resetAt: expiresAt
    }
  }

  if (entry.count >= limit) {
    throw new AppError(
      'Too many requests. Please retry later.',
      429,
      'RATE_LIMIT_EXCEEDED'
    )
  }

  entry.count += 1
  store.set(key, entry)

  return {
    remaining: Math.max(limit - entry.count, 0),
    resetAt: entry.expiresAt
  }
}
