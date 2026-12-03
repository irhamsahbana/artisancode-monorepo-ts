import { AppEnv } from '@artisancode/types'
import { Context } from 'hono'

import { responseSuccess } from '@/common/rest_response'
import type { IAuthUsecase, VerifyCodeReq } from '@/contracts/auth.contract'

export function verifyLoginCodeHandler(usecase: IAuthUsecase) {
  return async (c: Context<AppEnv>) => {
    const body = c.get('body') as VerifyCodeReq
    const result = await usecase.verifyLoginCode(body)
    return c.json(responseSuccess(result, 'Berhasil masuk'))
  }
}
