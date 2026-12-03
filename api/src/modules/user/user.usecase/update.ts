import { AppError, ErrorCode } from '@artisancode/types'

import * as Entity from '@/entities/user.entity'

import { UserUsecaseDeps } from '../user.usecase'
import { sendInviteEmail } from './send-invite-email'

export async function updateUser(
  deps: UserUsecaseDeps,
  req: Entity.UpdateUserReq,
  invitedByName?: string,
): Promise<Entity.User> {
  const existing = await deps.repo.findById(req.id)
  if (!existing) {
    throw new AppError(ErrorCode.NOT_FOUND, 'User not found')
  }

  if (req.status === 'invited') {
    throw new AppError(
      ErrorCode.VALIDATION_ERROR,
      'Status tidak dapat diubah ke diundang secara manual',
    )
  }

  const isInvitedEmailChange =
    existing.status === 'invited' &&
    req.email !== undefined &&
    req.email.trim().toLowerCase() !== existing.email.toLowerCase()

  const invitedAt = isInvitedEmailChange ? new Date() : undefined
  const updated = await deps.repo.update(invitedAt ? { ...req, invited_at: invitedAt } : req)

  if (isInvitedEmailChange) {
    await sendInviteEmail(deps, updated, invitedAt ?? new Date(), invitedByName)
  } else if (deps.notifier && updated.email.toLowerCase() !== existing.email.toLowerCase()) {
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
