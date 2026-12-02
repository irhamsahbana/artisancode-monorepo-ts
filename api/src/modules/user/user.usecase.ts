import { withSpan } from '@artisancode/observability'

import { IUserRepo, IUserUsecase } from '@/contracts/user.contract'
import { createNotifier, type Notifier } from '@/modules/notification'

import { createUser } from './user.usecase/create'
import { deleteUser } from './user.usecase/delete'
import { findUserById } from './user.usecase/find-by-id'
import { findUserByUsername } from './user.usecase/find-by-username'
import { findUserList } from './user.usecase/find-list'
import { loginUser } from './user.usecase/login'
import { refreshUserToken } from './user.usecase/refresh-token'
import { updateUser } from './user.usecase/update'

export interface UserUsecaseDeps {
  repo: IUserRepo
  notifier?: Notifier
}

export function createUserUsecase(repo: IUserRepo, notifier?: Notifier): IUserUsecase {
  const deps: UserUsecaseDeps = { repo, notifier: notifier ?? createNotifier() }

  return {
    create: (req) => withSpan('UserUsecase.create', () => createUser(deps, req)),
    login: (req) => withSpan('UserUsecase.login', () => loginUser(deps, req)),
    refreshToken: (req) => withSpan('UserUsecase.refreshToken', () => refreshUserToken(deps, req)),
    findList: (req) => withSpan('UserUsecase.findList', () => findUserList(deps, req)),
    findById: (id) => withSpan('UserUsecase.findById', () => findUserById(deps, id)),
    findByUsername: (username) =>
      withSpan('UserUsecase.findByUsername', () => findUserByUsername(deps, username)),
    update: (req) => withSpan('UserUsecase.update', () => updateUser(deps, req)),
    delete: (id, requestedById) =>
      withSpan('UserUsecase.delete', () => deleteUser(deps, id, requestedById)),
  }
}

export default createUserUsecase
