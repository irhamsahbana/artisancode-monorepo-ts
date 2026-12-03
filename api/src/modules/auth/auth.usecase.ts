import { withSpan } from '@artisancode/observability'

import type {
  IAuthUsecase,
  RequestEmailChangeReq,
  RequestLoginCodeReq,
  VerifyCodeReq,
  VerifyEmailChangeReq,
} from '@/contracts/auth.contract'

import { type AuthUsecaseDeps, resolveAuthDeps } from './auth.usecase/helpers'
import { requestEmailChange } from './auth.usecase/request-email-change'
import { requestLoginCode } from './auth.usecase/request-login-code'
import { verifyEmailChange } from './auth.usecase/verify-email-change'
import { verifyLoginCode } from './auth.usecase/verify-login-code'

export type { AuthUsecaseDeps }

export function createAuthUsecase(deps: AuthUsecaseDeps = {}): IAuthUsecase {
  const resolved = resolveAuthDeps(deps)

  return {
    requestLoginCode: (req: RequestLoginCodeReq) =>
      withSpan('AuthUsecase.requestLoginCode', () => requestLoginCode(resolved, req)),
    verifyLoginCode: (req: VerifyCodeReq) =>
      withSpan('AuthUsecase.verifyLoginCode', () => verifyLoginCode(resolved, req)),
    requestEmailChange: (userId: string, req: RequestEmailChangeReq) =>
      withSpan('AuthUsecase.requestEmailChange', () => requestEmailChange(resolved, userId, req)),
    verifyEmailChange: (userId: string, req: VerifyEmailChangeReq) =>
      withSpan('AuthUsecase.verifyEmailChange', () => verifyEmailChange(resolved, userId, req)),
  }
}

export default createAuthUsecase
