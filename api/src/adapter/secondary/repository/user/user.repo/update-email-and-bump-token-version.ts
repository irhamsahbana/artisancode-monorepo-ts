import { and, eq, isNull, sql } from 'drizzle-orm'

import { getExecutor } from '@/common/executor'
import { users } from '@/db/schema'
import * as Entity from '@/entities/user.entity'

import { UserRepoDeps } from '../user.repo'

export async function updateEmailAndBumpTokenVersion(
  deps: UserRepoDeps,
  id: string,
  email: string,
): Promise<Entity.User | null> {
  const [row] = await getExecutor()
    .update(users)
    .set({
      email,
      tokenVersion: sql`${users.tokenVersion} + 1`,
      updatedAt: sql`now()`,
    })
    .where(and(eq(users.id, id), isNull(users.deletedAt)))
    .returning()

  return row ? deps.toEntity(row) : null
}
