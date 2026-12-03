import { env } from '@/config/env'
import type { SetupStatusRes } from '@/contracts/setup.contract'

import { resolveSetupDeps, SetupUsecaseDeps } from './helpers'

export async function getSetupStatus(deps: SetupUsecaseDeps): Promise<SetupStatusRes> {
  const d = resolveSetupDeps(deps)
  const userCount = await d.repo.countUsers()
  const mailConfig = d.systemMailRepo ? await d.systemMailRepo.get() : null
  const hasSystemMail = Boolean(
    (mailConfig && mailConfig.encryptedPassword) || (env.SMTP.HOST && env.SMTP.PORT),
  )

  return {
    needsSetup: (userCount === 0 || !hasSystemMail) && d.tokenStore.hasToken(),
    hasSystemMail,
  }
}
