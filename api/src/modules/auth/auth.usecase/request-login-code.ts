import type { RequestLoginCodeReq, RequestLoginCodeRes } from '@/contracts/auth.contract'

import {
  assertMailConfigured,
  checkCooldown,
  isDeleted,
  type ResolvedAuthDeps,
  sendLoginCode,
} from './helpers'

export async function requestLoginCode(
  deps: ResolvedAuthDeps,
  req: RequestLoginCodeReq,
): Promise<RequestLoginCodeRes> {
  const email = req.email.trim().toLowerCase()
  const answer: RequestLoginCodeRes = { sent: true, retryAfterSeconds: 60 }
  if (!email) return answer

  await assertMailConfigured(deps)
  await checkCooldown(deps, email, 'login')

  const user = await deps.userRepo.findByEmailForLogin(email)
  if (!user || user.status !== 'active' || isDeleted(user)) {
    return answer
  }

  await sendLoginCode(deps, email)
  return answer
}
