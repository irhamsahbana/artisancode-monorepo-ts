import { AppError, ErrorCode } from '@artisancode/types'

import type { RequestEmailChangeReq, RequestLoginCodeRes } from '@/contracts/auth.contract'

import {
  assertMailConfigured,
  checkCooldown,
  isDeleted,
  type ResolvedAuthDeps,
  sendCode,
} from './helpers'

export async function requestEmailChange(
  deps: ResolvedAuthDeps,
  userId: string,
  req: RequestEmailChangeReq,
): Promise<RequestLoginCodeRes> {
  const newEmail = req.newEmail.trim().toLowerCase()
  const currentUser = await deps.userRepo.findById(userId)
  if (!currentUser || isDeleted(currentUser)) {
    throw new AppError(ErrorCode.NOT_FOUND, 'User not found')
  }

  if (newEmail === currentUser.email.trim().toLowerCase()) {
    throw new AppError(ErrorCode.VALIDATION_ERROR, 'Email baru harus berbeda dari email saat ini')
  }

  const existing = await deps.userRepo.findByEmailForLogin(newEmail)
  if (existing) {
    throw new AppError(ErrorCode.CONFLICT, 'Alamat email sudah digunakan')
  }

  await assertMailConfigured(deps)
  await checkCooldown(deps, newEmail, 'email_change')

  await sendCode(deps, newEmail, 'email_change', { userId })
  return { sent: true, retryAfterSeconds: 60 }
}
