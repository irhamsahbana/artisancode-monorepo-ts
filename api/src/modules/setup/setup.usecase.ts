import { withSpan } from '@artisancode/observability'

import type { ISetupRepo, ISetupUsecase, SetupReq, SetupStatusRes } from '@/contracts/setup.contract'
import type { LoginRes } from '@/entities/user.entity'
import type { issueSession } from '@/modules/user/user.usecase/issue-session'

import { getSetupStatus } from './setup.usecase/get-status'
import { initSetupTokenIfNeeded } from './setup.usecase/init-setup-token'
import { completeSetup } from './setup.usecase/setup'

import type { ISetupTokenStore } from './setup.token-store'
import type { SetupUsecaseDeps } from './setup.usecase/helpers'

export type { SetupUsecaseDeps }

export function createSetupUsecase(
  repo: ISetupRepo,
  tokenStore?: ISetupTokenStore,
  issueSessionFn?: typeof issueSession,
): ISetupUsecase {
  const deps: SetupUsecaseDeps = {
    repo,
    tokenStore,
    issueSessionFn,
  }

  return {
    initSetupTokenIfNeeded: () =>
      withSpan('SetupUsecase.initSetupTokenIfNeeded', () => initSetupTokenIfNeeded(deps)),
    getStatus: () => withSpan('SetupUsecase.getStatus', () => getSetupStatus(deps)),
    setup: (req: SetupReq): Promise<LoginRes> =>
      withSpan('SetupUsecase.setup', () => completeSetup(deps, req)),
  }
}

export class SetupUsecase implements ISetupUsecase {
  private readonly deps: SetupUsecaseDeps

  constructor(deps: SetupUsecaseDeps) {
    this.deps = deps
  }

  public async initSetupTokenIfNeeded(): Promise<string | null> {
    return withSpan('SetupUsecase.initSetupTokenIfNeeded', () =>
      initSetupTokenIfNeeded(this.deps),
    )
  }

  public async getStatus(): Promise<SetupStatusRes> {
    return withSpan('SetupUsecase.getStatus', () => getSetupStatus(this.deps))
  }

  public async setup(req: SetupReq): Promise<LoginRes> {
    return withSpan('SetupUsecase.setup', () => completeSetup(this.deps, req))
  }
}

export default createSetupUsecase
