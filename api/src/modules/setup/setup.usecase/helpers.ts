import type { ISetupRepo } from '@/contracts/setup.contract'
import type { ISystemMailRepo } from '@/contracts/system_mail.contract'
import type { TransportFactory } from '@/modules/system_mail/system_mail.transport'
import { issueSession } from '@/modules/user/user.usecase/issue-session'

import { setupTokenStore, type ISetupTokenStore } from '../setup.token-store'

export interface SetupUsecaseDeps {
  repo: ISetupRepo
  tokenStore?: ISetupTokenStore
  issueSessionFn?: typeof issueSession
  systemMailRepo?: ISystemMailRepo
  transportFactory?: TransportFactory
}

export function resolveSetupDeps(deps: SetupUsecaseDeps) {
  return {
    repo: deps.repo,
    tokenStore: deps.tokenStore ?? setupTokenStore,
    issueSessionFn: deps.issueSessionFn ?? issueSession,
    systemMailRepo: deps.systemMailRepo,
    transportFactory: deps.transportFactory,
  }
}
