import { withSpan } from '@artisancode/observability'

import { IUserRepo } from '@/contracts/user.contract'
import { users } from '@/db/schema'
import * as Entity from '@/entities/user.entity'

import { checkExistingUser } from './user.repo/check-existing-user'
import { createUser } from './user.repo/create'
import { deleteUser } from './user.repo/delete'
import { findUserByEmailForLogin } from './user.repo/find-by-email-for-login'
import { findUserById } from './user.repo/find-by-id'
import { findUserByPhone } from './user.repo/find-by-phone'
import { findUserList } from './user.repo/find-list'
import { updateUser } from './user.repo/update'

export interface UserRepoDeps {
  toEntity: (data: typeof users.$inferSelect) => Entity.User
}

function toEntity(data: typeof users.$inferSelect): Entity.User {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password, ...rest } = data
  return rest as unknown as Entity.User
}

export function createUserRepo(): IUserRepo {
  const deps: UserRepoDeps = { toEntity }

  return {
    create: (req) => withSpan('UserRepo.create', () => createUser(deps, req)),

    checkExistingUser: (email) =>
      withSpan('UserRepo.checkExistingUser', () => checkExistingUser(email)),
    findList: (req) => withSpan('UserRepo.findList', () => findUserList(deps, req)),
    findById: (id) => withSpan('UserRepo.findById', () => findUserById(deps, id)),
    findByPhone: (phone) => withSpan('UserRepo.findByPhone', () => findUserByPhone(deps, phone)),
    findByEmailForLogin: (email) =>
      withSpan('UserRepo.findByEmailForLogin', () => findUserByEmailForLogin(email)),
    update: (req) => withSpan('UserRepo.update', () => updateUser(deps, req)),
    delete: (id) => withSpan('UserRepo.delete', () => deleteUser(id)),
  }
}

export default createUserRepo
