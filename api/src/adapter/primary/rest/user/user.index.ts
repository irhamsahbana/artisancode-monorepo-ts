import { Hono } from 'hono'

import { createUserRepo } from '@/adapter/secondary/repository/user/user.repo'
import { authenticate } from '@/common/middlewares/auth.middleware'
import { requirePermission } from '@/common/middlewares/permission.middleware'
import { rateLimit, RateLimitKey } from '@/common/middlewares/rate_limit.middleware'
import { validate, validateQuery } from '@/common/middlewares/validation.middleware'
import { createUserUsecase } from '@/modules/user/user.usecase'

import { createUserHandlerDeps } from './user.handler'
import * as Schema from './user.schema'

const router = new Hono()
const repo = createUserRepo()
const usecase = createUserUsecase(repo)
const handler = createUserHandlerDeps(usecase)

router.post('/logout', authenticate, handler.logout)
router.post('/refresh-token', validate(Schema.refreshTokenSchema), handler.refreshToken)

// Self-service — any authenticated user manages their own account, no
// module permission applies here.
router.get('/me', authenticate, handler.me)
router.patch('/me', authenticate, validate(Schema.updateAccountSchema), handler.updateAccount)

router.post(
  '/',
  authenticate,
  requirePermission('users.create'),
  validate(Schema.createUserSchema),
  handler.create,
)
router.get(
  '/',
  authenticate,
  requirePermission('users.view'),
  validateQuery(Schema.getUserListSchema),
  handler.findList,
)
router.get('/:id', authenticate, requirePermission('users.view'), handler.findById)
router.put(
  '/:id',
  authenticate,
  requirePermission('users.update'),
  validate(Schema.updateUserSchema),
  handler.update,
)
router.post(
  '/:id/resend-invite',
  authenticate,
  requirePermission('users.update'),
  rateLimit({
    windowMs: 60_000,
    max: 5,
    keyPrefix: RateLimitKey.USER_RESEND_INVITE,
    by: (c) => c.req.param('id') ?? '',
  }),
  handler.resendInvite,
)
router.delete('/:id', authenticate, requirePermission('users.delete'), handler.delete)

export default router
