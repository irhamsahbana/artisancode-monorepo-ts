import { AppEnv } from '@artisancode/types'
import { Context } from 'hono'

import { responseSuccess } from '@/common/rest_response'
import { getUserContext } from '@/common/store/user-context'
import type { IAuthUsecase } from '@/contracts/auth.contract'

export function requestEmailChangeHandler(usecase: IAuthUsecase) {
  return async (c: Context<AppEnv>) => {
    const user = getUserContext()
    const body = c.get('body') as { new_email: string }
    const result = await usecase.requestEmailChange(user?.id || '', {
      newEmail: body.new_email,
    })
    return c.json(responseSuccess(result, 'Kode verifikasi telah dikirim ke email baru Anda.'))
  }
}
