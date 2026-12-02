import { AppEnv } from '@artisancode/types'
import { Context } from 'hono'

import { responseSuccess } from '@/common/rest_response'
import type { ISetupUsecase } from '@/contracts/setup.contract'

export function getStatusHandler(usecase: ISetupUsecase) {
  return async (c: Context<AppEnv>) => {
    const result = await usecase.getStatus()
    return c.json(responseSuccess(result), 200)
  }
}
