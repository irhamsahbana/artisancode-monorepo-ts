import { withSpan } from '@artisancode/observability'
import { AppEnv } from '@artisancode/types'
import { Context } from 'hono'

import type { ISystemMailUsecase } from '@/contracts/system_mail.contract'

import { getSystemMailHandler } from './get'
import { testSystemMailHandler } from './test'
import { updateSystemMailHandler } from './update'

export function createSystemMailHandler(usecase: ISystemMailUsecase) {
  const handlers = {
    get: getSystemMailHandler(usecase),
    update: updateSystemMailHandler(usecase),
    test: testSystemMailHandler(usecase),
  }

  return {
    get: (c: Context<AppEnv>) => withSpan('SystemMailHandler.get', () => handlers.get(c)),
    update: (c: Context<AppEnv>) => withSpan('SystemMailHandler.update', () => handlers.update(c)),
    test: (c: Context<AppEnv>) => withSpan('SystemMailHandler.test', () => handlers.test(c)),
  }
}
