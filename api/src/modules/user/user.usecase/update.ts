import { AppError, ErrorCode } from '@artisancode/types'

import * as Entity from '@/entities/user.entity'

import { UserUsecaseDeps } from '../user.usecase'

export async function updateUser(
  deps: UserUsecaseDeps,
  req: Entity.UpdateUserReq,
): Promise<Entity.User> {
  const existing = await deps.repo.findById(req.id)
  if (!existing) {
    throw new AppError(ErrorCode.NOT_FOUND, 'User not found')
  }
  const updated = await deps.repo.update(req)

  if (deps.notifier && updated.email.toLowerCase() !== existing.email.toLowerCase()) {
    void deps.notifier.notify({
      type: 'account_credentials_changed',
      userId: updated.id,
      userName: updated.name,
      toEmail: updated.email,
      previousEmail: existing.email,
      phone: updated.phone || null,
      changedFields: ['email'],
      changedAt: new Date(),
    })
  }

  return updated
}
