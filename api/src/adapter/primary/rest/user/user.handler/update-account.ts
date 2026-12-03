import { AppEnv, AppError, ErrorCode } from '@artisancode/types'
import { and, eq, isNull, sql } from 'drizzle-orm'
import { Context } from 'hono'

import { getExecutor } from '@/common/executor'
import { responseSuccess } from '@/common/rest_response'
import { getUserContext } from '@/common/store/user-context'
import { users } from '@/db/schema'

export function updateAccountHandler() {
  return async (c: Context<AppEnv>) => {
    const body = c.get('body') as { name: string }
    const user = getUserContext()
    const userId = user?.id || ''

    const [updated] = await getExecutor()
      .update(users)
      .set({
        name: body.name,
        updatedAt: sql`now()`,
      })
      .where(and(eq(users.id, userId), isNull(users.deletedAt)))
      .returning()

    if (!updated) throw new AppError(ErrorCode.NOT_FOUND, 'User not found')

    return c.json(
      responseSuccess(
        { id: updated.id, name: updated.name, email: updated.email },
        'Account updated successfully',
      ),
    )
  }
}
