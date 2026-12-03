import { AppError, ErrorCode } from '@artisancode/types'

import * as Entity from '@/entities/user.entity'

import type { UserUsecaseDeps } from '../user.usecase'

export async function createUser(
  deps: UserUsecaseDeps,
  req: Entity.CreateUserReq,
): Promise<Entity.User> {
  const existing = await deps.repo.checkExistingUser(req.email)
  if (existing) {
    throw new AppError(ErrorCode.VALIDATION_ERROR, 'Email already registered')
  }

  return deps.repo.create(req)
}
