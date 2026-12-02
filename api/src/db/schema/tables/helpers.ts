import { sql } from 'drizzle-orm'
import { timestamp, uuid } from 'drizzle-orm/pg-core'

// ---------------------------------------------------------------------------
// Reusable column helpers for all tables
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// default ID (Postgres 18 built-in uuidv7(); app layer uses Bun.randomUUIDv7())
// ---------------------------------------------------------------------------
export const defaultId = uuid('id')
  .primaryKey()
  .default(sql`uuidv7()`)

export const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}

export const softDelete = {
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}
