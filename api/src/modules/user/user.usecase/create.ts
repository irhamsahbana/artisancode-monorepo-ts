import { AppError, ErrorCode } from '@artisancode/types'

import * as Entity from '@/entities/user.entity'

import { sendInviteEmail } from './send-invite-email'

import type { UserUsecaseDeps } from '../user.usecase'

export async function createUser(
  deps: UserUsecaseDeps,
  req: Entity.CreateUserReq,
  invitedByName?: string,
): Promise<Entity.CreateUserRes> {
  const existing = await deps.repo.checkExistingUser(req.email)
  if (existing) {
    throw new AppError(ErrorCode.VALIDATION_ERROR, 'Email already registered')
  }

  const invitedAt = new Date()
  const user = await deps.repo.create({
    ...req,
    status: 'invited',
    invited_at: invitedAt,
  })

  const inviteSent = await sendInviteEmail(deps, user, invitedAt, invitedByName)
  return { ...user, inviteSent }
}
