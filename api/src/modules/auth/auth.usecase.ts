import { withSpan } from '@artisancode/observability'

import type { IAuthUsecase, RequestLoginCodeReq, VerifyCodeReq } from '@/contracts/auth.contract'

import { type AuthUsecaseDeps, resolveAuthDeps } from './auth.usecase/helpers'
import { requestLoginCode } from './auth.usecase/request-login-code'
import { verifyLoginCode } from './auth.usecase/verify-login-code'

export type { AuthUsecaseDeps }

export function createAuthUsecase(deps: AuthUsecaseDeps = {}): IAuthUsecase {
  const resolved = resolveAuthDeps(deps)

  return {
    requestLoginCode: (req: RequestLoginCodeReq) =>
      withSpan('AuthUsecase.requestLoginCode', () => requestLoginCode(resolved, req)),
    verifyLoginCode: (req: VerifyCodeReq) =>
      withSpan('AuthUsecase.verifyLoginCode', () => verifyLoginCode(resolved, req)),
  }
}

export default createAuthUsecase
