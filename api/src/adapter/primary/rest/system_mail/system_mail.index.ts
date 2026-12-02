import { Hono } from 'hono'

import { createSystemMailRepo } from '@/adapter/secondary/repository/system_mail/system_mail.repo'
import { authenticate } from '@/common/middlewares/auth.middleware'
import { requirePermission } from '@/common/middlewares/permission.middleware'
import { RateLimitKey, rateLimit } from '@/common/middlewares/rate_limit.middleware'
import { validate } from '@/common/middlewares/validation.middleware'
import { createSystemMailUsecase } from '@/modules/system_mail/system_mail.usecase'

import { createSystemMailHandler } from './system_mail.handler'
import * as Schema from './system_mail.schema'

const router = new Hono()
const repo = createSystemMailRepo()
const usecase = createSystemMailUsecase(repo)
const handler = createSystemMailHandler(usecase)

router.get('/', authenticate, requirePermission('system_mail.view'), handler.get)

router.put(
  '/',
  authenticate,
  requirePermission('system_mail.update'),
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    keyPrefix: RateLimitKey.SYSTEM_MAIL_WRITE,
  }),
  validate(Schema.upsertSystemMailSchema),
  handler.update,
)

router.post(
  '/test',
  authenticate,
  requirePermission('system_mail.update'),
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    keyPrefix: RateLimitKey.SYSTEM_MAIL_TEST,
  }),
  validate(Schema.testSystemMailSchema),
  handler.test,
)

export default router
