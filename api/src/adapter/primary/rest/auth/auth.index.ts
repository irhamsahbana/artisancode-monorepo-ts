import { Hono } from 'hono'

import { authenticate } from '@/common/middlewares/auth.middleware'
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

router.post(
  '/email-change/request-code',
  authenticate,
  validate(Schema.requestEmailChangeSchema),
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    keyPrefix: RateLimitKey.AUTH_EMAIL_CHANGE_REQUEST,
    by: authRateLimitComposite,
  }),
  handler.requestEmailChange,
)

router.post(
  '/email-change/verify-code',
  authenticate,
  validate(Schema.verifyEmailChangeSchema),
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    keyPrefix: RateLimitKey.AUTH_EMAIL_CHANGE_VERIFY,
    by: authRateLimitComposite,
  }),
  handler.verifyEmailChange,
)

export default router
