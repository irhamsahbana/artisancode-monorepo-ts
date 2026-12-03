import { and, eq, isNull, sql } from 'drizzle-orm'

import { getExecutor } from '@/common/executor'
import { emailOtps } from '@/db/schema'
import type { OtpPendingData, OtpPurpose } from '@/db/schema/tables/email_otp'

export async function createOtp(data: {
  email: string
  purpose: OtpPurpose
  codeHash: string
  expiresAt: Date
  pendingData?: OtpPendingData | null
}): Promise<void> {
  // Invalidate earlier live OTPs for this (email, purpose)
  await getExecutor()
    .update(emailOtps)
    .set({ consumedAt: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(emailOtps.email, data.email),
        eq(emailOtps.purpose, data.purpose),
        isNull(emailOtps.consumedAt),
      ),
    )

  // Also invalidate any earlier pending email_change OTP for the same user (even for a different new_email)
  if (data.purpose === 'email_change' && data.pendingData && 'userId' in data.pendingData) {
    await getExecutor()
      .update(emailOtps)
      .set({ consumedAt: new Date(), updatedAt: new Date() })
      .where(
        and(
          eq(emailOtps.purpose, 'email_change'),
          isNull(emailOtps.consumedAt),
          sql`${emailOtps.pendingData}->>'userId' = ${data.pendingData.userId}`,
        ),
      )
  }

  await getExecutor().insert(emailOtps).values({
    email: data.email,
    purpose: data.purpose,
    codeHash: data.codeHash,
    expiresAt: data.expiresAt,
    pendingData: data.pendingData,
  })
}
