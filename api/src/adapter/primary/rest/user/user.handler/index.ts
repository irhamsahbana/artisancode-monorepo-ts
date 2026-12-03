import { withSpan } from '@artisancode/observability'
import { AppEnv } from '@artisancode/types'
import { Context } from 'hono'

import { IUserUsecase } from '@/contracts/user.contract'

import { createUserHandler } from './create'
import { deleteUserHandler } from './delete'
import { findUserByIdHandler } from './find-by-id'
import { findUserListHandler } from './find-list'
import { logoutHandler } from './logout'
import { getMeHandler } from './me'
import { refreshTokenHandler } from './refresh-token'
import { resendInviteHandler } from './resend-invite'
import { updateUserHandler } from './update'
import { updateAccountHandler } from './update-account'

export function createUserHandlerDeps(usecase: IUserUsecase) {
  const handlers = {
    create: createUserHandler(usecase),
    logout: logoutHandler(),
    refreshToken: refreshTokenHandler(usecase),
    findList: findUserListHandler(usecase),
    findById: findUserByIdHandler(usecase),
    me: getMeHandler(usecase),
    updateAccount: updateAccountHandler(),
    update: updateUserHandler(usecase),
    delete: deleteUserHandler(usecase),
    resendInvite: resendInviteHandler(usecase),
  }

  return {
    create: (c: Context<AppEnv>) => withSpan('UserHandler.create', () => handlers.create(c)),
    logout: (c: Context<AppEnv>) => withSpan('UserHandler.logout', () => handlers.logout(c)),
    refreshToken: (c: Context<AppEnv>) =>
      withSpan('UserHandler.refreshToken', () => handlers.refreshToken(c)),
    findList: (c: Context<AppEnv>) => withSpan('UserHandler.findList', () => handlers.findList(c)),
    findById: (c: Context<AppEnv>) => withSpan('UserHandler.findById', () => handlers.findById(c)),
    me: (c: Context<AppEnv>) => withSpan('UserHandler.me', () => handlers.me(c)),
    updateAccount: (c: Context<AppEnv>) =>
      withSpan('UserHandler.updateAccount', () => handlers.updateAccount(c)),
    update: (c: Context<AppEnv>) => withSpan('UserHandler.update', () => handlers.update(c)),
    delete: (c: Context<AppEnv>) => withSpan('UserHandler.delete', () => handlers.delete(c)),
    resendInvite: (c: Context<AppEnv>) =>
      withSpan('UserHandler.resendInvite', () => handlers.resendInvite(c)),
  }
}

export { createUserHandlerDeps as createUserHandler }
