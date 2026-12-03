import { and, desc, eq } from 'drizzle-orm'

import { getExecutor } from '@/common/executor'
import { emailOtps } from '@/db/schema'
import type { OtpPurpose } from '@/db/schema/tables/email_otp'

export async function findRecentOtp(
  email: string,
  purpose: OtpPurpose,
): Promise<{ createdAt: Date } | null> {
  const rows = await getExecutor()
    .select({ createdAt: emailOtps.createdAt })
    .from(emailOtps)
    .where(and(eq(emailOtps.email, email), eq(emailOtps.purpose, purpose)))
    .orderBy(desc(emailOtps.createdAt))
    .limit(1)
  return rows[0] ?? null
}
