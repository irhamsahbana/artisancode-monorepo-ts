import { count, isNull } from 'drizzle-orm'

import { getExecutor } from '@/common/executor'
import { users } from '@/db/schema'

export async function countUsers(): Promise<number> {
  const [result] = await getExecutor()
    .select({ count: count() })
    .from(users)
    .where(isNull(users.deletedAt))
  return Number(result?.count ?? 0)
}
