import { withSpan } from '@artisancode/observability'

import { createSystemMailRepo } from '@/adapter/secondary/repository/system_mail/system_mail.repo'
import type { IEmailSender } from '@/contracts/integration/email.contract'
import type { ISystemMailUsecase } from '@/contracts/system_mail.contract'
import { IUserRepo, IUserUsecase } from '@/contracts/user.contract'
import { createNotifier, type Notifier } from '@/modules/notification'
import { createSystemMailUsecase } from '@/modules/system_mail/system_mail.usecase'

import { createUser } from './user.usecase/create'
import { deleteUser } from './user.usecase/delete'
import { findUserById } from './user.usecase/find-by-id'
import { findUserList } from './user.usecase/find-list'
import { refreshUserToken } from './user.usecase/refresh-token'
import { resendInvite } from './user.usecase/resend-invite'
import { updateUser } from './user.usecase/update'

export interface UserUsecaseDeps {
  repo: IUserRepo
  notifier?: Notifier
  systemMailUsecase?: ISystemMailUsecase
  emailSender?: IEmailSender
}

export function createUserUsecase(
  repo: IUserRepo,
  notifier?: Notifier,
  mailDeps?: Pick<UserUsecaseDeps, 'systemMailUsecase' | 'emailSender'>,
): IUserUsecase {
  const deps: UserUsecaseDeps = {
    repo,
    notifier: notifier ?? createNotifier(),
    systemMailUsecase:
      mailDeps?.systemMailUsecase ?? createSystemMailUsecase(createSystemMailRepo()),
    emailSender: mailDeps?.emailSender,
  }

  return {
    create: (req, invitedByName) =>
      withSpan('UserUsecase.create', () => createUser(deps, req, invitedByName)),
    refreshToken: (req) => withSpan('UserUsecase.refreshToken', () => refreshUserToken(deps, req)),
    findList: (req) => withSpan('UserUsecase.findList', () => findUserList(deps, req)),
    findById: (id) => withSpan('UserUsecase.findById', () => findUserById(deps, id)),
    update: (req, invitedByName) =>
      withSpan('UserUsecase.update', () => updateUser(deps, req, invitedByName)),
    delete: (id, requestedById) =>
      withSpan('UserUsecase.delete', () => deleteUser(deps, id, requestedById)),
    resendInvite: (userId, invitedByName) =>
      withSpan('UserUsecase.resendInvite', () => resendInvite(deps, userId, invitedByName)),
  }
}

export default createUserUsecase
