import { and, eq, gt, isNull, lt, sql } from 'drizzle-orm'

import { getExecutor } from '@/common/executor'
import { emailOtps } from '@/db/schema'

export async function claimOtpAttempt(id: string): Promise<boolean> {
  const rows = await getExecutor()
    .update(emailOtps)
    .set({ attempts: sql`${emailOtps.attempts} + 1`, updatedAt: new Date() })
    .where(
      and(
        eq(emailOtps.id, id),
        lt(emailOtps.attempts, 5),
        isNull(emailOtps.consumedAt),
        gt(emailOtps.expiresAt, new Date()),
      ),
    )
    .returning({ id: emailOtps.id })
  return rows.length > 0
}
