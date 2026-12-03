import { boolean, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

import { userStatusEnum } from '../enums'
import { defaultId, softDelete, timestamps } from './helpers'

// ---------------------------------------------------------------------------
// User
// ---------------------------------------------------------------------------
export const users = pgTable('users', {
  id: defaultId,
  roleId: uuid('role_id').notNull(),
  name: text('name').notNull().default(''),
  email: text('email').notNull().unique(),
  phone: text('phone').notNull().default(''),
  countryCode: text('country_code').notNull().default('62'),
  status: userStatusEnum('status').notNull().default('active'),
  invitedAt: timestamp('invited_at', { withTimezone: true }),
  isProtected: boolean('is_protected').notNull().default(false),
  tokenVersion: integer('token_version').notNull().default(0),
  ...timestamps,
  ...softDelete,
})
