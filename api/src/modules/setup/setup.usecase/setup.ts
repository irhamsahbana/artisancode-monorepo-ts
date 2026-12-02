import { AppError, ErrorCode } from '@artisancode/types'

import type { SetupReq } from '@/contracts/setup.contract'
import type { LoginRes } from '@/entities/user.entity'

import { resolveSetupDeps, SetupUsecaseDeps } from './helpers'

export async function completeSetup(deps: SetupUsecaseDeps, req: SetupReq): Promise<LoginRes> {
  const d = resolveSetupDeps(deps)
  const currentCount = await d.repo.countUsers()
  if (currentCount > 0) {
    throw new AppError(ErrorCode.CONFLICT, 'Setup has already been completed')
  }

  if (!d.tokenStore.verifyToken(req.token)) {
    throw new AppError(ErrorCode.UNAUTHORIZED, 'Invalid setup token')
  }

  const adminEmail = req.email.trim().toLowerCase()
  const adminUsername = req.username.trim().toLowerCase()

  const session = await d.repo.withSetupLock(async () => {
    const lockedCount = await d.repo.countUsers()
    if (lockedCount > 0 || !d.tokenStore.hasToken()) {
      throw new AppError(ErrorCode.CONFLICT, 'Setup has already been completed')
    }

    const user = await d.repo.createInitialAdmin({
      name: req.name.trim(),
      username: adminUsername,
      email: adminEmail,
      password: req.password,
    })

    return await d.issueSessionFn(user)
  })

  // Clear only after the transaction commits so a rollback keeps the setup token usable.
  d.tokenStore.clearToken()

  return session
}
