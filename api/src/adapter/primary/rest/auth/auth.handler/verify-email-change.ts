import { AppEnv } from '@artisancode/types'
import { Context } from 'hono'

import { responseSuccess } from '@/common/rest_response'
import { getUserContext } from '@/common/store/user-context'
import type { IAuthUsecase } from '@/contracts/auth.contract'

export function verifyEmailChangeHandler(usecase: IAuthUsecase) {
  return async (c: Context<AppEnv>) => {
    const user = getUserContext()
    const body = c.get('body') as { new_email: string; code: string }
    const result = await usecase.verifyEmailChange(user?.id || '', {
      newEmail: body.new_email,
      code: body.code,
    })
    return c.json(responseSuccess(result, 'Email berhasil diperbarui.'))
  }
}
