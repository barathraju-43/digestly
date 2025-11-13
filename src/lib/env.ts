import { z } from 'zod'

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().min(1),
  CLERK_SECRET_KEY: z.string().min(1),
  CLERK_WEBHOOK_SECRET: z.string().optional(),
  GROQ_API_KEY: z.string().min(1),
  GROQ_MODEL: z.string().default('llama-3.3-70b-versatile'),
  RESEND_API_KEY: z.string().optional(),
  RESEND_INBOUND_SECRET: z.string().min(1),
  SENTRY_DSN: z.string().url().optional(),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info').optional(),
  INNGEST_API_KEY: z.string().optional(),
  INNGEST_SIGNING_KEY: z.string().optional(),
  CRON_SECRET: z.string().optional(),
  NEXT_PUBLIC_URL: z.string().url(),
  FORWARDING_DOMAIN: z.string().default('digest.example.com').optional(),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development')
})

const rawEnv = {
  DATABASE_URL: process.env.DATABASE_URL,
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
  CLERK_SECRET_KEY: process.env.CLERK_SECRET_KEY,
  CLERK_WEBHOOK_SECRET: process.env.CLERK_WEBHOOK_SECRET,
  GROQ_API_KEY: process.env.GROQ_API_KEY,
  GROQ_MODEL: process.env.GROQ_MODEL,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  RESEND_INBOUND_SECRET: process.env.RESEND_INBOUND_SECRET,
  SENTRY_DSN: process.env.SENTRY_DSN,
  LOG_LEVEL: process.env.LOG_LEVEL,
  INNGEST_API_KEY: process.env.INNGEST_API_KEY,
  INNGEST_SIGNING_KEY: process.env.INNGEST_SIGNING_KEY,
  CRON_SECRET: process.env.CRON_SECRET,
  NEXT_PUBLIC_URL: process.env.NEXT_PUBLIC_URL,
  FORWARDING_DOMAIN: process.env.FORWARDING_DOMAIN,
  NODE_ENV: process.env.NODE_ENV
}

const sanitizedEnv = Object.fromEntries(
  Object.entries(rawEnv).map(([key, value]) => {
    const trimmed = typeof value === 'string' ? value.trim() : value
    return [key, trimmed ? trimmed : undefined]
  })
)

const parsed = envSchema.safeParse(sanitizedEnv)

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `[${issue.path.join('.')}] ${issue.message}`)
    .join('\n')

  throw new Error(`Invalid environment variables:\n${issues}`)
}

export const env = parsed.data
