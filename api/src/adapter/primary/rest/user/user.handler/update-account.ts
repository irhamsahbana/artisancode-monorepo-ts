import { AppEnv, AppError, ErrorCode } from '@artisancode/types'
import { and, eq, isNull, sql } from 'drizzle-orm'
import { Context } from 'hono'

import { getExecutor } from '@/common/executor'
import { responseSuccess } from '@/common/rest_response'
import { getUserContext } from '@/common/store/user-context'
import { users } from '@/db/schema'
import { createNotifier, type Notifier } from '@/modules/notification'

export function updateAccountHandler(notifier: Notifier = createNotifier()) {
  return async (c: Context<AppEnv>) => {
    const body = c.get('body')
    const user = getUserContext()
    const userId = user?.id || ''

    const [existing] = await getExecutor()
      .select({
        email: users.email,
        name: users.name,
        phone: users.phone,
      })
      .from(users)
      .where(and(eq(users.id, userId), isNull(users.deletedAt)))
      .limit(1)

    if (!existing) throw new AppError(ErrorCode.NOT_FOUND, 'User not found')

    const updates: Record<string, unknown> = {
      updatedAt: sql`now()`,
    }

    if (body.name !== undefined) updates.name = body.name
    if (body.email !== undefined) updates.email = body.email

    const [updated] = await getExecutor()
      .update(users)
      .set(updates)
      .where(and(eq(users.id, userId), isNull(users.deletedAt)))
      .returning()

    if (!updated) throw new AppError(ErrorCode.NOT_FOUND, 'User not found')

    const emailChanged =
      body.email !== undefined && updated.email.toLowerCase() !== existing.email.toLowerCase()
    if (emailChanged) {
      void notifier.notify({
        type: 'account_credentials_changed',
        userId: updated.id,
        userName: updated.name,
        toEmail: updated.email,
        previousEmail: existing.email,
        phone: updated.phone || null,
        changedFields: ['email'],
        changedAt: new Date(),
      })
    }

    return c.json(
      responseSuccess(
        { id: updated.id, name: updated.name, email: updated.email },
        'Account updated successfully',
      ),
    )
  }
}
