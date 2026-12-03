import { Hono } from 'hono'

import {
  RateLimitKey,
  authRateLimitComposite,
  rateLimit,
} from '@/common/middlewares/rate_limit.middleware'
import { validate } from '@/common/middlewares/validation.middleware'
import { createAuthUsecase } from '@/modules/auth/auth.usecase'

import { createAuthHandler } from './auth.handler'
import * as Schema from './auth.schema'

const router = new Hono()
const usecase = createAuthUsecase()
const handler = createAuthHandler(usecase)

router.post(
  '/login/request-code',
  validate(Schema.requestLoginCodeSchema),
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    keyPrefix: RateLimitKey.AUTH_LOGIN_REQUEST,
    by: authRateLimitComposite,
  }),
  handler.requestLoginCode,
)

router.post(
  '/login/verify-code',
  validate(Schema.verifyCodeSchema),
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    keyPrefix: RateLimitKey.AUTH_LOGIN_VERIFY,
    by: authRateLimitComposite,
  }),
  handler.verifyLoginCode,
)

export default router
