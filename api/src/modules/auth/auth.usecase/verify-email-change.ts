import { AppError, ErrorCode } from '@artisancode/types'

import type { VerifyEmailChangeReq } from '@/contracts/auth.contract'
import type { LoginRes } from '@/entities/user.entity'

import { claimAndCompare, invalidCode, isDeleted, type ResolvedAuthDeps } from './helpers'

export async function verifyEmailChange(
  deps: ResolvedAuthDeps,
  userId: string,
  req: VerifyEmailChangeReq,
): Promise<LoginRes> {
  const newEmail = req.newEmail.trim().toLowerCase()
  const otp = await deps.tokenRepo.findActiveOtp(newEmail, 'email_change')
  if (
    !otp ||
    !otp.pendingData ||
    !('userId' in otp.pendingData) ||
    otp.pendingData.userId !== userId
  ) {
    throw invalidCode()
  }

  await claimAndCompare(deps, otp, newEmail, req.code)

  const currentUser = await deps.userRepo.findById(userId)
  if (!currentUser || isDeleted(currentUser)) {
    throw new AppError(ErrorCode.NOT_FOUND, 'User not found')
  }
  const oldEmail = currentUser.email

  const session = await deps.transactor.withinTransaction(async () => {
    if (!(await deps.tokenRepo.consumeOtp(otp.id))) throw invalidCode()

    const taken = await deps.userRepo.findByEmailForLogin(newEmail)
    if (taken && taken.id !== userId) {
      throw new AppError(ErrorCode.CONFLICT, 'Alamat email sudah digunakan')
    }

    const updated = await deps.userRepo.updateEmailAndBumpTokenVersion(userId, newEmail)
    if (!updated) throw new AppError(ErrorCode.NOT_FOUND, 'User not found')

    return await deps.issueSessionFn(updated)
  })

  // Notify the OLD address after commit; failure must not undo the change
  void deps.notifier.notify({
    type: 'account_credentials_changed',
    userId,
    userName: session.name,
    toEmail: oldEmail,
    previousEmail: oldEmail,
    phone: session.phone || null,
    changedFields: ['email'],
    changedAt: new Date(),
  })

  return session
}
