import { withSpan } from '@artisancode/observability'
import { AppEnv } from '@artisancode/types'
import { Context } from 'hono'

import type { IAuthUsecase } from '@/contracts/auth.contract'

import { requestEmailChangeHandler } from './request-email-change'
import { requestLoginCodeHandler } from './request-login-code'
import { verifyEmailChangeHandler } from './verify-email-change'
import { verifyLoginCodeHandler } from './verify-login-code'

export function createAuthHandler(usecase: IAuthUsecase) {
  const handlers = {
    requestLoginCode: requestLoginCodeHandler(usecase),
    verifyLoginCode: verifyLoginCodeHandler(usecase),
    requestEmailChange: requestEmailChangeHandler(usecase),
    verifyEmailChange: verifyEmailChangeHandler(usecase),
  }

  return {
    requestLoginCode: (c: Context<AppEnv>) =>
      withSpan('AuthHandler.requestLoginCode', () => handlers.requestLoginCode(c)),
    verifyLoginCode: (c: Context<AppEnv>) =>
      withSpan('AuthHandler.verifyLoginCode', () => handlers.verifyLoginCode(c)),
    requestEmailChange: (c: Context<AppEnv>) =>
      withSpan('AuthHandler.requestEmailChange', () => handlers.requestEmailChange(c)),
    verifyEmailChange: (c: Context<AppEnv>) =>
      withSpan('AuthHandler.verifyEmailChange', () => handlers.verifyEmailChange(c)),
  }
}
