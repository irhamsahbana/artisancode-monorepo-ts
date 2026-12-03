import { AppEnv } from '@artisancode/types'
import { describe, expect, it } from 'bun:test'
import { Hono } from 'hono'
import jwt from 'jsonwebtoken'

import { createAuthenticate } from '@/common/middlewares/auth.middleware'
import { env } from '@/config/env'

describe('authenticate middleware — token_version', () => {
  function makeApp(state: { tokenVersion: number; status: string } | null) {
    const app = new Hono<AppEnv>()
    const auth = createAuthenticate({
      isTokenBlockedFn: async () => false,
      findUserTokenState: async () => state,
      getPermissionsFn: async () => ['customers.view'],
    })
    app.get('/protected', auth, (c) => c.json({ ok: true }))
    return app
  }

  it('rejects a JWT without token_version', async () => {
    const tokenWithoutVersion = jwt.sign(
      { id: 'user-1', role_id: 'role-1', name: 'Andi' },
      env.JWT.SECRET,
      { expiresIn: '15m' },
    )

    const res = await makeApp({ tokenVersion: 0, status: 'active' }).request('/protected', {
      headers: { Authorization: `Bearer ${tokenWithoutVersion}` },
    })
    expect(res.status).toBe(401)
  })

  it('rejects a JWT with an old token_version after email change and accepts the new one', async () => {
    const app = makeApp({ tokenVersion: 1, status: 'active' })
    const staleToken = jwt.sign(
      { id: 'user-1', role_id: 'role-1', name: 'Andi', token_version: 0 },
      env.JWT.SECRET,
      { expiresIn: '15m' },
    )

    const staleRes = await app.request('/protected', {
      headers: { Authorization: `Bearer ${staleToken}` },
    })
    expect(staleRes.status).toBe(401)

    const freshToken = jwt.sign(
      { id: 'user-1', role_id: 'role-1', name: 'Andi', token_version: 1 },
      env.JWT.SECRET,
      { expiresIn: '15m' },
    )
    const okRes = await app.request('/protected', {
      headers: { Authorization: `Bearer ${freshToken}` },
    })
    expect(okRes.status).toBe(200)
  })
})
