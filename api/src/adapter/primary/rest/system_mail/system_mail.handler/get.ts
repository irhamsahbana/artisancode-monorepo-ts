import { AppEnv } from '@artisancode/types'
import { Context } from 'hono'

import { responseSuccess } from '@/common/rest_response'
import type { ISystemMailUsecase } from '@/contracts/system_mail.contract'

export function getSystemMailHandler(usecase: ISystemMailUsecase) {
  return async (c: Context<AppEnv>) => {
    const data = await usecase.get()
    return c.json(responseSuccess(data))
  }
}
