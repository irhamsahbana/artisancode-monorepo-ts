import { AppEnv } from '@artisancode/types'
import { Context } from 'hono'

import { responseSuccess } from '@/common/rest_response'
import type { ISetupUsecase, SetupReq } from '@/contracts/setup.contract'

export function setupHandler(usecase: ISetupUsecase) {
  return async (c: Context<AppEnv>) => {
    const body = c.get('validatedBody') as SetupReq
    const result = await usecase.setup(body)
    return c.json(responseSuccess(result, 'Initial setup completed'), 201)
  }
}
