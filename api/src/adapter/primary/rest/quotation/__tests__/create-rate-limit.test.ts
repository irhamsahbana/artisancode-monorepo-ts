import { AppEnv } from '@artisancode/types'
import { describe, expect, it } from 'bun:test'
import { Hono } from 'hono'

import { RateLimitKey, rateLimit } from '@/common/middlewares/rate_limit.middleware'

describe('Quotation public RFQ rate limit', () => {
  it('returns 429 on the 6th request from the same IP within 15 minutes', async () => {
    const app = new Hono<AppEnv>()
    app.post(
      '/',
      rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 5,
        keyPrefix: RateLimitKey.QUOTATION_CREATE,
      }),
      (c) => c.json({ success: true }, 201),
    )

    const ip = `203.0.113.${Math.floor(Math.random() * 200) + 1}`
    for (let i = 0; i < 5; i++) {
      const res = await app.request('/', {
        method: 'POST',
        headers: { 'x-forwarded-for': ip },
      })
      expect(res.status).toBe(201)
    }

    const sixth = await app.request('/', {
      method: 'POST',
      headers: { 'x-forwarded-for': ip },
    })
    expect(sixth.status).toBe(429)
  })
})
