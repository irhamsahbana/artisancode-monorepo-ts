import { and, eq, isNull, lte } from 'drizzle-orm'

import { enqueueWhatsAppSend } from '@/adapter/secondary/queue/whatsapp-send.queue'
import { getExecutor } from '@/common/executor'
import logger from '@/config/logger'
import { broadcastTemplates } from '@/db/schema'

/**
 * Run every minute (triggered by jobs/scheduler.ts): dispatch any broadcast
 * template whose scheduledAt has passed. Enqueues directly without resolving
 * encrypted audience filters so the scheduler never needs ENCRYPTION_KEYS;
 * jobId `broadcast:${templateId}` dedupes a still-in-flight send.
 */
export async function runDueBroadcastsCron(): Promise<void> {
  const due = await getExecutor()
    .select({ id: broadcastTemplates.id, name: broadcastTemplates.name })
    .from(broadcastTemplates)
    .where(
      and(
        eq(broadcastTemplates.status, 'scheduled'),
        lte(broadcastTemplates.scheduledAt, new Date()),
        isNull(broadcastTemplates.deletedAt),
      ),
    )

  if (due.length === 0) return

  for (const template of due) {
    try {
      await enqueueWhatsAppSend({ kind: 'broadcast', templateId: template.id })
      logger.info('Dispatched scheduled broadcast', {
        label: 'CRON',
        data: { templateId: template.id, name: template.name },
      })
    } catch (error) {
      logger.error('Failed to dispatch scheduled broadcast', {
        label: 'CRON',
        data: {
          templateId: template.id,
          error: error instanceof Error ? error.message : String(error),
        },
      })
    }
  }
}
