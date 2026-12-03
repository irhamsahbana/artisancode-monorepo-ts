import { AppEnv } from '@artisancode/types'
import { Context } from 'hono'

import { responseSuccess } from '@/common/rest_response'
import type { IAuthUsecase, RequestLoginCodeReq } from '@/contracts/auth.contract'

export function requestLoginCodeHandler(usecase: IAuthUsecase) {
  return async (c: Context<AppEnv>) => {
    const body = c.get('body') as RequestLoginCodeReq
    const result = await usecase.requestLoginCode(body)
    return c.json(responseSuccess(result, 'Jika email terdaftar, kode masuk telah dikirim.'))
  }
}
