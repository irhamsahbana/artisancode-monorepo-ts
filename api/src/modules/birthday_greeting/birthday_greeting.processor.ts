import { and, eq, isNotNull, isNull } from 'drizzle-orm'

import { contactFieldContext, decryptOptional } from '@/common/encryption'
import { getExecutor } from '@/common/executor'
import { WhatsAppSendJobData, WhatsAppSendRecipient } from '@/common/queue/whatsapp-send.queue'
import { env } from '@/config/env'
import logger from '@/config/logger'
import { IBirthdayGreetingRepo } from '@/contracts/birthday_greeting.contract'
import { contacts, customers } from '@/db/schema'
import * as Entity from '@/entities/birthday_greeting.entity'
import { getWhatsAppProvider } from '@/integrations/whatsapp'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

type BirthdayGreetingJobData = Extract<WhatsAppSendJobData, { kind: 'birthday-greeting' }>

export interface BirthdayCandidateRow {
  contactId: string
  contactName: string
  whatsapp: string | null
  dateOfBirth: string | null
  religion: string | null
  gender: 'male' | 'female' | null
}

/**
 * Filter candidate rows by decrypted religion and today's MM-DD birthday.
 * Exported for unit testing.
 */
export function filterBirthdayRecipients(
  candidates: BirthdayCandidateRow[],
  audienceReligion: string | null,
  todayMMDD: string,
): WhatsAppSendRecipient[] {
  const recipients: WhatsAppSendRecipient[] = []
  for (const c of candidates) {
    if (!c.whatsapp) continue
    if (audienceReligion) {
      const religion = decryptOptional(c.religion, contactFieldContext(c.contactId, 'religion'))
      if (religion !== audienceReligion) continue
    }
    const dob = decryptOptional(c.dateOfBirth, contactFieldContext(c.contactId, 'date_of_birth'))
    if (dob?.slice(5, 10) !== todayMMDD) continue
    recipients.push({
      contactId: c.contactId,
      contactName: c.contactName,
      whatsapp: c.whatsapp,
      gender: c.gender ?? undefined,
    })
  }
  return recipients
}

/**
 * BullMQ worker body: resolves today's birthday recipients (decrypting
 * dateOfBirth and religion in app code), sends greetings sequentially with
 * throttling, then records the results.
 */
export async function processBirthdayGreeting(
  _data: BirthdayGreetingJobData,
  repo: IBirthdayGreetingRepo,
): Promise<void> {
  const settings = await repo.find()
  if (!settings || !settings.enabled) {
    logger.info('Birthday greeting disabled or not configured, skipping', { label: 'WORKER' })
    return
  }

  const conditions = [
    isNull(contacts.deletedAt),
    isNull(customers.deletedAt),
    isNotNull(contacts.dateOfBirth),
  ]

  if (settings.audienceGender) {
    conditions.push(eq(contacts.gender, settings.audienceGender))
  }
  if (settings.audienceSegmentationId) {
    conditions.push(eq(customers.segmentationId, settings.audienceSegmentationId))
  }
  if (settings.audienceCustomerStatus) {
    conditions.push(
      eq(customers.status, settings.audienceCustomerStatus as 'prospect' | 'active' | 'inactive'),
    )
  }

  const candidates = await getExecutor()
    .select({
      contactId: contacts.id,
      contactName: contacts.name,
      whatsapp: contacts.whatsapp,
      dateOfBirth: contacts.dateOfBirth,
      religion: contacts.religion,
      gender: contacts.gender,
    })
    .from(contacts)
    .innerJoin(customers, eq(contacts.customerId, customers.id))
    .where(and(...conditions))

  const todayMMDD = new Date().toISOString().slice(5, 10)
  const recipients = filterBirthdayRecipients(candidates, settings.audienceReligion, todayMMDD)

  if (recipients.length === 0) {
    logger.info('No birthdays today matching audience filters', { label: 'WORKER' })
    return
  }

  const provider = getWhatsAppProvider()
  const { SEND_DELAY_MIN_MS, SEND_DELAY_MAX_MS } = env.WHATSAPP
  const randomDelayMs = () =>
    SEND_DELAY_MIN_MS + Math.random() * (SEND_DELAY_MAX_MS - SEND_DELAY_MIN_MS)

  const recipientLogs: Entity.BirthdayGreetingRecipientLog[] = []
  for (const contact of recipients) {
    const sapaan = contact.gender === 'female' ? 'Ibu' : 'Bapak'
    const message = settings.message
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

  await repo.recordSend(recipientLogs)
}
