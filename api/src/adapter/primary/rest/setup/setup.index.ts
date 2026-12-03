import { Hono } from 'hono'

import { createSetupRepo } from '@/adapter/secondary/repository/setup/setup.repo'
import { createSystemMailRepo } from '@/adapter/secondary/repository/system_mail/system_mail.repo'
import { RateLimitKey, rateLimit } from '@/common/middlewares/rate_limit.middleware'
import { validate } from '@/common/middlewares/validation.middleware'
import { createSetupUsecase } from '@/modules/setup/setup.usecase'

import { createSetupHandlerDeps } from './setup.handler'
import * as Schema from './setup.schema'

const router = new Hono()
const repo = createSetupRepo()
const systemMailRepo = createSystemMailRepo()
const usecase = createSetupUsecase(repo, undefined, undefined, systemMailRepo)
const handler = createSetupHandlerDeps(usecase)

router.get('/status', handler.getStatus)

router.post(
  '/test-mail',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    keyPrefix: RateLimitKey.SETUP_REQUEST,
  }),
  validate(Schema.setupTestMailSchema),
  handler.testMail,
)

router.post(
  '/',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    keyPrefix: RateLimitKey.SETUP_REQUEST,
  }),
  validate(Schema.setupSchema),
  handler.setup,
)

export default router
