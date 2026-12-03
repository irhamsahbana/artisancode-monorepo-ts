import { AppEnv, ErrorCode } from '@artisancode/types'
import { Context, Next } from 'hono'

import { hitRateLimit } from '@/adapter/secondary/cache/rate-limit-cache'
import { responseError } from '@/common/rest_response'

// Centralized so every limited route is discoverable here instead of as a
// free-typed string scattered across route files — add new routes' keys here.
export const RateLimitKey = {
  AUTH_LOGIN_REQUEST: 'auth:login:request',
  AUTH_LOGIN_VERIFY: 'auth:login:verify',
  AUTH_EMAIL_CHANGE_REQUEST: 'auth:email-change:request',
  AUTH_EMAIL_CHANGE_VERIFY: 'auth:email-change:verify',
  WA_LOGIN_REQUEST: 'wa-login:request',
  WA_LOGIN_STATUS: 'wa-login:status',
  SETUP_REQUEST: 'setup:request',
  SYSTEM_MAIL_WRITE: 'system-mail:write',
  SYSTEM_MAIL_TEST: 'system-mail:test',
  QUOTATION_CREATE: 'quotation:create',
  USER_RESEND_INVITE: 'user:resend-invite',
} as const
export type RateLimitKey = (typeof RateLimitKey)[keyof typeof RateLimitKey]

interface RateLimitOptions {
  /** Window size in milliseconds. */
  windowMs: number
  /** Max requests allowed per key within the window. */
  max: number
  /** Namespaces the counter so different routes don't share a bucket. */
  keyPrefix: RateLimitKey
  /** Custom rate-limit key suffix (defaults to client IP). */
  by?: (c: Context<AppEnv>) => string
}

function clientIp(c: Context): string {
  return (
    c.req.header('x-forwarded-for')?.split(',')[0]?.trim() || c.req.header('x-real-ip') || 'unknown'
  )
}

/** Composite key combining client IP and normalized email from validated body. */
export function authRateLimitComposite(c: Context<AppEnv>): string {
  const body = c.get('body') as { email?: string; new_email?: string } | undefined
  const email = (body?.email ?? body?.new_email)?.trim().toLowerCase() || ''
  return email ? `${clientIp(c)}:${email}` : clientIp(c)
}

export function rateLimit({ windowMs, max, keyPrefix, by }: RateLimitOptions) {
  return async (c: Context<AppEnv>, next: Next) => {
    const subject = by ? by(c) : clientIp(c)
    const { count, retryAfterMs } = await hitRateLimit(`${keyPrefix}:${subject}`, windowMs)

    if (count > max) {
      c.header('Retry-After', String(Math.ceil(retryAfterMs / 1000)))
      return c.json(
        responseError(
          'Terlalu banyak percobaan, coba lagi nanti.',
          undefined,
          ErrorCode.TOO_MANY_REQUESTS,
        ),
        429,
      )
    }

    await next()
  }
}
