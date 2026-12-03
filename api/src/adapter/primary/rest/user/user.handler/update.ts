import { AppEnv } from '@artisancode/types'
import { Context } from 'hono'

import { responseSuccess } from '@/common/rest_response'
import { getUserContext } from '@/common/store/user-context'
import { IUserUsecase } from '@/contracts/user.contract'
import * as Entity from '@/entities/user.entity'

export function updateUserHandler(usecase: IUserUsecase) {
  return async (c: Context<AppEnv>) => {
    const id = c.req.param('id') ?? ''
    const body = c.get('body')
    const actor = getUserContext()

    const payload = { ...body, id } as Entity.UpdateUserReq

    const data = await usecase.update(payload, actor?.name)
    return c.json(responseSuccess(data, 'User updated successfully'))
  }
}
