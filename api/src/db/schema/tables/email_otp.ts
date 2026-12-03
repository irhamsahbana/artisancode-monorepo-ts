import { index, integer, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core'

import { defaultId, timestamps } from './helpers'

export type OtpPurpose = 'login' | 'email_change'
export interface OtpPendingData {
  userId: string
}

export const emailOtps = pgTable(
  'email_otps',
  {
    id: defaultId,
    email: text('email').notNull(),
    purpose: text('purpose').$type<OtpPurpose>().notNull(),
    codeHash: text('code_hash').notNull(),
    attempts: integer('attempts').notNull().default(0),
    pendingData: jsonb('pending_data').$type<OtpPendingData>(),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
    consumedAt: timestamp('consumed_at', { withTimezone: true, mode: 'date' }),
    ...timestamps,
  },
  (t) => [index('email_otps_email_purpose_idx').on(t.email, t.purpose)],
)
