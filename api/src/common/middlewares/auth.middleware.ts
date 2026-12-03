import { AppEnv, ErrorCode, JwtPayload } from '@artisancode/types'
import { and, eq, isNull } from 'drizzle-orm'
import { Context, Next } from 'hono'
import jwt from 'jsonwebtoken'

import { isTokenBlocked } from '@/adapter/secondary/cache/token-blocklist-cache'
import { createRoleAndPermissionRepo } from '@/adapter/secondary/repository/role_and_permission/role_and_permission.repo'
import { getExecutor } from '@/common/executor'
import { verifyToken } from '@/common/jwt'
import { responseError } from '@/common/rest_response'
import { runWithUserContext } from '@/common/store/user-context'
import logger from '@/config/logger'
import { users } from '@/db/schema'
import { createRoleAndPermissionUsecase } from '@/modules/role_and_permission/role_and_permission.usecase'

const roleAndPermissionUsecase = createRoleAndPermissionUsecase(createRoleAndPermissionRepo())

export interface AuthenticateDeps {
  isTokenBlockedFn?: (token: string) => Promise<boolean>
  findUserTokenState?: (id: string) => Promise<{ tokenVersion: number; status: string } | null>
  getPermissionsFn?: (roleId: string) => Promise<string[]>
}

async function defaultFindUserTokenState(id: string) {
  const [row] = await getExecutor()
    .select({ tokenVersion: users.tokenVersion, status: users.status })
    .from(users)
    .where(and(eq(users.id, id), isNull(users.deletedAt)))
    .limit(1)
  return row ?? null
}

export function createAuthenticate(deps: AuthenticateDeps = {}) {
  const checkBlocked = deps.isTokenBlockedFn ?? isTokenBlocked
  const findState = deps.findUserTokenState ?? defaultFindUserTokenState
  const getPerms =
    deps.getPermissionsFn ??
    ((roleId: string) => roleAndPermissionUsecase.getPermissionNamesByRoleId(roleId))

  return async (c: Context<AppEnv>, next: Next) => {
    const authHeader = c.req.header('authorization')

    if (!authHeader) {
      return c.json(
        responseError('Authorization header missing', undefined, ErrorCode.UNAUTHORIZED),
        401,
      )
    }

    const token = authHeader.split(' ')[1]

    if (!token) {
      return c.json(responseError('Token missing', undefined, ErrorCode.UNAUTHORIZED), 401)
    }

    if (await checkBlocked(token)) {
      return c.json(responseError('Token invalid', undefined, ErrorCode.AUTH_TOKEN_INVALID), 401)
    }

    try {
      const decoded = verifyToken(token) as JwtPayload & { token_version?: unknown }
      if (typeof decoded.token_version !== 'number') {
        return c.json(responseError('Token invalid', undefined, ErrorCode.AUTH_TOKEN_INVALID), 401)
      }
      const row = await findState(decoded.id)
      if (!row || row.status !== 'active' || row.tokenVersion !== decoded.token_version) {
        return c.json(responseError('Token invalid', undefined, ErrorCode.AUTH_TOKEN_INVALID), 401)
      }
      decoded.permissions = await getPerms(decoded.role_id)
      c.set('user', decoded)
      return runWithUserContext(decoded, () => next())
    } catch (error) {
      logger.error('Error authenticating token:', error)
      if (error instanceof jwt.TokenExpiredError) {
        return c.json(responseError('Token expired', undefined, ErrorCode.AUTH_TOKEN_EXPIRED), 401)
      }
      return c.json(responseError('Invalid token', undefined, ErrorCode.AUTH_TOKEN_INVALID), 401)
    }
  }
}

export const authenticate = createAuthenticate()
