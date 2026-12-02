import { withSpan } from '@artisancode/observability'

import type { ISetupRepo } from '@/contracts/setup.contract'

import { countUsers } from './setup.repo/count-users'
import { createInitialAdmin } from './setup.repo/create-initial-admin'
import { withSetupLock } from './setup.repo/with-setup-lock'

export function createSetupRepo(): ISetupRepo {
  return {
    countUsers: () => withSpan('SetupRepo.countUsers', () => countUsers()),
    withSetupLock: <T>(fn: () => Promise<T>) =>
      withSpan('SetupRepo.withSetupLock', () => withSetupLock(fn)),
    createInitialAdmin: (data) =>
      withSpan('SetupRepo.createInitialAdmin', () => createInitialAdmin(data)),
  }
}

export default createSetupRepo
