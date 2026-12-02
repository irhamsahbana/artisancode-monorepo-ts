import { AppEnv } from '@artisancode/types'
import { Context } from 'hono'

import { responseSuccess } from '@/common/rest_response'
import type { ISystemMailUsecase } from '@/contracts/system_mail.contract'

export function testSystemMailHandler(usecase: ISystemMailUsecase) {
  return async (c: Context<AppEnv>) => {
    const body = c.get('body') as {
      host: string
      port: number
      secure: boolean
      username: string
      password?: string
      from_address?: string
      from_name?: string
      to?: string
    }
    await usecase.test(
      {
        host: body.host,
        port: body.port,
        secure: body.secure,
        username: body.username,
        password: body.password,
        fromAddress: body.from_address,
        fromName: body.from_name,
        to: body.to,
      },
      '',
    )
    return c.json(responseSuccess(null, 'Email uji berhasil dikirim'))
  }
}
