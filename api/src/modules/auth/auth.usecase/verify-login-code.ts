import { AppError, ErrorCode } from '@artisancode/types'

import type { VerifyCodeReq } from '@/contracts/auth.contract'
import type { LoginRes } from '@/entities/user.entity'
import { isInviteExpired } from '@/modules/user/user.constants'

import { claimAndCompare, invalidCode, isDeleted, type ResolvedAuthDeps } from './helpers'

export async function verifyLoginCode(
  deps: ResolvedAuthDeps,
  req: VerifyCodeReq,
): Promise<LoginRes> {
  const email = req.email.trim().toLowerCase()
  const otp = await deps.tokenRepo.findActiveOtp(email, 'login')
  await claimAndCompare(deps, otp, email, req.code)
  if (!otp) throw invalidCode()

  const consumed = await deps.tokenRepo.consumeOtp(otp.id)
  if (!consumed) throw invalidCode()

  const user = await deps.userRepo.findByEmailForLogin(email)
  if (!user) throw invalidCode()
  if (user.status === 'inactive' || isDeleted(user)) {
    throw new AppError(ErrorCode.FORBIDDEN, 'User account is inactive')
  }

  let userToLogin = user
  if (user.status === 'invited') {
    if (isInviteExpired(user.invitedAt)) throw invalidCode()
    const activated = await deps.userRepo.activateUser(user.id)
    if (!activated) throw invalidCode()
    userToLogin = activated
  }

  return await deps.issueSessionFn(userToLogin)
}
