import { and, eq, isNull } from 'drizzle-orm'

import { getExecutor } from '@/common/executor'
import { emailOtps } from '@/db/schema'
import type { OtpPurpose } from '@/db/schema/tables/email_otp'

export async function createOtp(data: {
  email: string
  purpose: OtpPurpose
  codeHash: string
  expiresAt: Date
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

  await getExecutor().insert(emailOtps).values({
    email: data.email,
    purpose: data.purpose,
    codeHash: data.codeHash,
    expiresAt: data.expiresAt,
  })
}
