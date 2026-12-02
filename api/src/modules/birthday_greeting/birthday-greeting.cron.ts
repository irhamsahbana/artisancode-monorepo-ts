import { enqueueWhatsAppSend } from '@/adapter/secondary/queue/whatsapp-send.queue'
import { createBirthdayGreetingRepo } from '@/adapter/secondary/repository/birthday_greeting/birthday_greeting.repo'
import logger from '@/config/logger'

/**
 * Run once daily (triggered by jobs/scheduler.ts): if birthday greetings are
 * enabled, enqueue the birthday-greeting job. Audience resolution (which
 * decrypts dateOfBirth and religion) happens in the worker, because the
 * scheduler/cron processes do not have ENCRYPTION_KEYS.
 */
export async function runBirthdayGreetingCron(): Promise<void> {
  const settings = await createBirthdayGreetingRepo().find()

  if (!settings || !settings.enabled) {
    logger.info('Birthday greeting disabled or not configured, skipping', { label: 'CRON' })
    return
  }

  await enqueueWhatsAppSend({ kind: 'birthday-greeting' })
  logger.info('Enqueued birthday greeting job', { label: 'CRON' })
}
