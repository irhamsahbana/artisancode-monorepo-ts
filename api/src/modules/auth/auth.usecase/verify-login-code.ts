import { AppError, ErrorCode } from '@artisancode/types'

import type { VerifyCodeReq } from '@/contracts/auth.contract'
import type { LoginRes } from '@/entities/user.entity'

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

  return await deps.issueSessionFn(user)
}
