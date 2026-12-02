import type { ISetupRepo } from '@/contracts/setup.contract'
import { issueSession } from '@/modules/user/user.usecase/issue-session'

import { setupTokenStore, type ISetupTokenStore } from '../setup.token-store'

export interface SetupUsecaseDeps {
  repo: ISetupRepo
  tokenStore?: ISetupTokenStore
  issueSessionFn?: typeof issueSession
}

export function resolveSetupDeps(deps: SetupUsecaseDeps) {
  return {
    repo: deps.repo,
    tokenStore: deps.tokenStore ?? setupTokenStore,
    issueSessionFn: deps.issueSessionFn ?? issueSession,
  }
}
