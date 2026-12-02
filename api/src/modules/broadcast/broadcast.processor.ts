import { and, eq, isNull } from 'drizzle-orm'

import { contactFieldContext, decryptOptional } from '@/common/encryption'
import { getExecutor } from '@/common/executor'
import { WhatsAppSendJobData } from '@/common/queue/whatsapp-send.queue'
import { env } from '@/config/env'
import logger from '@/config/logger'
import { IBroadcastRepo } from '@/contracts/broadcast.contract'
import { contacts, customers, users } from '@/db/schema'
import * as Entity from '@/entities/broadcast.entity'
import { getWhatsAppProvider } from '@/integrations/whatsapp'
import { createNotifier, type Notifier } from '@/modules/notification'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

type BroadcastSendJobData = Extract<WhatsAppSendJobData, { kind: 'broadcast' }>

export interface BroadcastProcessorDeps {
  notifier?: Notifier
  findSenderUser?: (
    userId: string,
  ) => Promise<{ name: string; email: string; phone: string } | null>
  delayMs?: () => number
}

async function defaultFindSenderUser(
  userId: string,
): Promise<{ name: string; email: string; phone: string } | null> {
  const [row] = await getExecutor()
    .select({ name: users.name, email: users.email, phone: users.phone })
    .from(users)
    .where(and(eq(users.id, userId), isNull(users.deletedAt)))
    .limit(1)
  return row ?? null
}

/**
 * BullMQ worker body: sends a broadcast template to its audience sequentially
 * with throttling, then records per-contact results.
 */
export async function processBroadcastSend(
  data: BroadcastSendJobData,
  repo: IBroadcastRepo,
  deps: BroadcastProcessorDeps = {},
): Promise<void> {
  const exec = getExecutor()
  const template = await exec.query.broadcastTemplates.findFirst({
    where: (t, { eq, and, isNull }) => and(eq(t.id, data.templateId), isNull(t.deletedAt)),
  })

  if (!template) {
    logger.warn('Broadcast template gone, skipping job', { templateId: data.templateId })
    return
  }
  if (template.status === 'sent') {
    // Already sent (e.g. job retried after recordSend succeeded)
    return
  }

  const conditions = [isNull(contacts.deletedAt), isNull(customers.deletedAt)]

  if (template.audienceGender) {
    conditions.push(eq(contacts.gender, template.audienceGender))
  }
  if (template.audienceSegmentationId) {
    conditions.push(eq(customers.segmentationId, template.audienceSegmentationId))
  }
  if (template.audienceCustomerStatus) {
    conditions.push(
      eq(customers.status, template.audienceCustomerStatus as 'prospect' | 'active' | 'inactive'),
    )
  }

  const candidateContacts = await exec
    .select({
      contactId: contacts.id,
      contactName: contacts.name,
      whatsapp: contacts.whatsapp,
      religion: contacts.religion,
      gender: contacts.gender,
    })
    .from(contacts)
    .innerJoin(customers, eq(contacts.customerId, customers.id))
    .where(and(...conditions))

  const targetContacts = template.audienceReligion
    ? candidateContacts.filter(
        (c) =>
          decryptOptional(c.religion, contactFieldContext(c.contactId, 'religion')) ===
          template.audienceReligion,
      )
    : candidateContacts

  const provider = getWhatsAppProvider()
  const { SEND_DELAY_MIN_MS, SEND_DELAY_MAX_MS } = env.WHATSAPP
  const randomDelayMs =
    deps.delayMs ??
    (() => SEND_DELAY_MIN_MS + Math.random() * (SEND_DELAY_MAX_MS - SEND_DELAY_MIN_MS))

  const recipientLogs: Entity.PerContactLog[] = []
  for (const contact of targetContacts) {
    if (!contact.whatsapp) {
      recipientLogs.push({
        contactId: contact.contactId,
        contactName: contact.contactName,
        status: 'failed',
        errorMessage: 'Missing WhatsApp number',
      })
      continue
    }

    const sapaan = contact.gender === 'female' ? 'Ibu' : 'Bapak'
    const message = template.message
      .replace(/\{\{\s*nama\s*\}\}/gi, contact.contactName)
      .replace(/\{\{\s*sapaan\s*\}\}/gi, sapaan)

    try {
      await provider.sendTextMessage({ to: contact.whatsapp, message })
      recipientLogs.push({
        contactId: contact.contactId,
        contactName: contact.contactName,
        status: 'sent',
        sentAt: new Date().toISOString(),
      })
    } catch (error) {
      recipientLogs.push({
        contactId: contact.contactId,
        contactName: contact.contactName,
        status: 'failed',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      })
    }

    // Randomized throttle to reduce ban risk on unofficial API
    await sleep(randomDelayMs())
  }

  await repo.recordSend(data.templateId, recipientLogs)

  if (data.sentByUserId) {
    const sentCount = recipientLogs.filter((r) => r.status === 'sent').length
    const failedCount = recipientLogs.filter((r) => r.status === 'failed').length
    const totalCount = recipientLogs.length
    const notifier = deps.notifier ?? createNotifier()
    const findSenderUser = deps.findSenderUser ?? defaultFindSenderUser

    void (async () => {
      try {
        const sender = await findSenderUser(data.sentByUserId as string)
        if (!sender) return
        await notifier.notify({
          type: 'broadcast_finished',
          templateId: template.id,
          templateName: template.name,
          toEmail: sender.email,
          phone: sender.phone || null,
          userName: sender.name,
          sentCount,
          failedCount,
          totalCount,
          finishedAt: new Date(),
        })
      } catch (err) {
        logger.warn('Failed to dispatch broadcast_finished notification', {
          templateId: template.id,
          err: err instanceof Error ? err.message : String(err),
        })
      }
    })()
  }
}
