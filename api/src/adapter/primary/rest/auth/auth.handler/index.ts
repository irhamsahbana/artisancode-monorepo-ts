import { withSpan } from '@artisancode/observability'
import { AppEnv } from '@artisancode/types'
import { Context } from 'hono'

import type { IAuthUsecase } from '@/contracts/auth.contract'

import { requestLoginCodeHandler } from './request-login-code'
import { verifyLoginCodeHandler } from './verify-login-code'

export function createAuthHandler(usecase: IAuthUsecase) {
  const handlers = {
    requestLoginCode: requestLoginCodeHandler(usecase),
    verifyLoginCode: verifyLoginCodeHandler(usecase),
  }

  return {
    requestLoginCode: (c: Context<AppEnv>) =>
      withSpan('AuthHandler.requestLoginCode', () => handlers.requestLoginCode(c)),
    verifyLoginCode: (c: Context<AppEnv>) =>
      withSpan('AuthHandler.verifyLoginCode', () => handlers.verifyLoginCode(c)),
  }
}
