import type { SetupStatusRes } from '@/contracts/setup.contract'

import { resolveSetupDeps, SetupUsecaseDeps } from './helpers'

export async function getSetupStatus(deps: SetupUsecaseDeps): Promise<SetupStatusRes> {
  const d = resolveSetupDeps(deps)
  const userCount = await d.repo.countUsers()
  return {
    needsSetup: userCount === 0 && d.tokenStore.hasToken(),
  }
}
