import { and, eq, gt, isNull } from 'drizzle-orm'

import { getExecutor } from '@/common/executor'
import { emailOtps } from '@/db/schema'

export async function consumeOtp(id: string): Promise<boolean> {
  const rows = await getExecutor()
    .update(emailOtps)
    .set({ consumedAt: new Date(), updatedAt: new Date() })
    .where(
      and(eq(emailOtps.id, id), isNull(emailOtps.consumedAt), gt(emailOtps.expiresAt, new Date())),
    )
    .returning({ id: emailOtps.id })
  return rows.length > 0
}
