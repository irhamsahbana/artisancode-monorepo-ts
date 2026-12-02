import { runMigrations } from 'bullmq'
import { Pool } from 'pg'

import { env } from '@/config/env'

export const WHATSAPP_SEND_QUEUE = 'whatsapp-send'

export interface WhatsAppSendRecipient {
  contactId: string
  contactName: string
  whatsapp: string
  // Used by birthday-greeting's {{sapaan}} placeholder; unused by broadcast.
  gender?: 'male' | 'female'
}

// Both broadcast (one-shot campaign, audience resolved at send time from
// templateId) and birthday-greeting (recurring, audience resolved by the worker
// so encrypted contact fields are only decrypted where ENCRYPTION_KEYS is set)
// share one queue/worker process — the same "send WA messages, throttled" concern.
export type WhatsAppSendJobData =
  | { kind: 'broadcast'; templateId: string; sentByUserId?: string }
  | { kind: 'birthday-greeting' }

const QUEUE_SCHEMA = 'bullmq'

// BullMQ owns this pool (built from config) and closes it on queue/worker close().
// Uses the unpooled DB connection: BullMQ pins search_path via a connection startup
// parameter, which Neon's pooled (pgbouncer) endpoint rejects.
export const whatsappQueueConnection = {
  connectionString: env.DATABASE.URL_UNPOOLED,
  ssl: env.DATABASE.SSL.ENABLED
    ? { rejectUnauthorized: env.DATABASE.SSL.REJECT_UNAUTHORIZED }
    : undefined,
  // Dedicated schema keeps BullMQ tables separated from app tables
  schema: QUEUE_SCHEMA,
}

let migrationsDone = false
/** Run BullMQ's Postgres schema migrations once per process. Both the producer and the worker call this before touching the queue. */
export async function ensureWhatsAppQueueSchema(): Promise<void> {
  if (migrationsDone) return
  const pool = new Pool(whatsappQueueConnection)
  const client = await pool.connect()
  try {
    await runMigrations(client, QUEUE_SCHEMA)
    migrationsDone = true
  } finally {
    client.release()
    await pool.end()
  }
}
