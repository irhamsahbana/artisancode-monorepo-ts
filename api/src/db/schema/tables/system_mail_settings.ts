import { boolean, integer, pgTable, text, uuid } from 'drizzle-orm/pg-core'

import { defaultId, timestamps } from './helpers'
import { users } from './user'

// ---------------------------------------------------------------------------
// SystemMailSettings (singleton SMTP config for system notifications)
// ---------------------------------------------------------------------------
export const systemMailSettings = pgTable('system_mail_settings', {
  id: defaultId,
  host: text('host').notNull(),
  port: integer('port').notNull(),
  secure: boolean('secure').notNull().default(true),
  username: text('username').notNull(),
  encryptedPassword: text('encrypted_password').notNull(),
  fromAddress: text('from_address').notNull(),
  fromName: text('from_name'),
  updatedBy: uuid('updated_by').references(() => users.id, { onDelete: 'set null' }),
  ...timestamps,
})
