import { AppEnv } from '@artisancode/types'
import { Context } from 'hono'

import { responseSuccess } from '@/common/rest_response'
import type { ISetupUsecase, SetupTestMailReq } from '@/contracts/setup.contract'

export function testSetupMailHandler(usecase: ISetupUsecase) {
  return async (c: Context<AppEnv>) => {
    const body = c.get('body') as SetupTestMailReq
    await usecase.testMail(body)
    return c.json(responseSuccess(null, 'Test email sent successfully'), 200)
  }
}
