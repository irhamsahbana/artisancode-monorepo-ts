import { and, eq, isNotNull, isNull, sql } from 'drizzle-orm'

import { getExecutor } from '@/common/executor'
import { users } from '@/db/schema'
import * as Entity from '@/entities/user.entity'
import { INVITE_EXPIRY_DAYS } from '@/modules/user/user.constants'

import { UserRepoDeps } from '../user.repo'

export async function activateUser(deps: UserRepoDeps, id: string): Promise<Entity.User | null> {
  const [row] = await getExecutor()
    .update(users)
    .set({ status: 'active', updatedAt: new Date() })
    // A user the admin deactivated or deleted meanwhile is not brought back by an old invitation
    .where(
      and(
        eq(users.id, id),
        eq(users.status, 'invited'),
        isNull(users.deletedAt),
        isNotNull(users.invitedAt),
        sql`${users.invitedAt} + (${INVITE_EXPIRY_DAYS} || ' days')::interval > now()`,
      ),
    )
    .returning()
  return row ? deps.toEntity(row) : null
}
