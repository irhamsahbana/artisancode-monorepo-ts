import { and, desc, eq, gt, isNull } from 'drizzle-orm'

import { getExecutor } from '@/common/executor'
import type { EmailOtpRecord } from '@/contracts/auth.contract'
import { emailOtps } from '@/db/schema'
import type { OtpPurpose } from '@/db/schema/tables/email_otp'

export async function findActiveOtp(
  email: string,
  purpose: OtpPurpose,
): Promise<EmailOtpRecord | null> {
  const rows = await getExecutor()
    .select()
    .from(emailOtps)
    .where(
      and(
        eq(emailOtps.email, email),
        eq(emailOtps.purpose, purpose),
        isNull(emailOtps.consumedAt),
        gt(emailOtps.expiresAt, new Date()),
      ),
    )
    .orderBy(desc(emailOtps.createdAt))
    .limit(1)

  const row = rows[0]
  if (!row) return null

  return {
    id: row.id,
    email: row.email,
    purpose: row.purpose,
    codeHash: row.codeHash,
    attempts: row.attempts,
    pendingData: row.pendingData,
    expiresAt: row.expiresAt,
    consumedAt: row.consumedAt,
    createdAt: row.createdAt,
  }
}
