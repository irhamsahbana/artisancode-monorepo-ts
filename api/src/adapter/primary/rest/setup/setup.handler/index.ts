import { withSpan } from '@artisancode/observability'
import { AppEnv } from '@artisancode/types'
import { Context } from 'hono'

import type { ISetupUsecase } from '@/contracts/setup.contract'

import { setupHandler } from './setup'
import { getStatusHandler } from './status'
import { testSetupMailHandler } from './test-mail'

export function createSetupHandlerDeps(usecase: ISetupUsecase) {
  const handlers = {
    getStatus: getStatusHandler(usecase),
    setup: setupHandler(usecase),
    testMail: testSetupMailHandler(usecase),
  }

  return {
    getStatus: (c: Context<AppEnv>) =>
      withSpan('SetupHandler.getStatus', () => handlers.getStatus(c)),
    setup: (c: Context<AppEnv>) => withSpan('SetupHandler.setup', () => handlers.setup(c)),
    testMail: (c: Context<AppEnv>) => withSpan('SetupHandler.testMail', () => handlers.testMail(c)),
  }
}
