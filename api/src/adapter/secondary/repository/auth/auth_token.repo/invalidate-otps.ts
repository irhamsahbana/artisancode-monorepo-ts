import { and, eq, isNull } from 'drizzle-orm'

import { getExecutor } from '@/common/executor'
import { emailOtps } from '@/db/schema'
import type { OtpPurpose } from '@/db/schema/tables/email_otp'

export async function invalidateOtps(email: string, purpose: OtpPurpose): Promise<void> {
  await getExecutor()
    .update(emailOtps)
    .set({ consumedAt: new Date(), updatedAt: new Date() })
    .where(
      and(eq(emailOtps.email, email), eq(emailOtps.purpose, purpose), isNull(emailOtps.consumedAt)),
    )
}
