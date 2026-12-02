import logger from '@/config/logger'
import type { IEmailSender } from '@/contracts/integration/email.contract'

import { renderNotification } from '../templates'

import type { NotificationChannel, NotificationEvent } from '../notification.types'

export interface EmailChannelDeps {
  getSystemEmailSender: () => Promise<IEmailSender | null>
  publicWebUrl: string
}

function resolveTargetEmails(event: NotificationEvent): string[] {
  switch (event.type) {
    case 'quotation_requested':
      return [...new Set(event.recipients.map((r) => r.email.trim()).filter(Boolean))]
    case 'account_credentials_changed': {
      const list = [event.toEmail.trim()]
      if (
        event.previousEmail &&
        event.previousEmail.trim().toLowerCase() !== event.toEmail.trim().toLowerCase()
      ) {
        list.push(event.previousEmail.trim())
      }
      return list.filter(Boolean)
    }
    case 'broadcast_finished':
      return event.toEmail.trim() ? [event.toEmail.trim()] : []
  }
}

export function createEmailChannel(deps: EmailChannelDeps): NotificationChannel {
  return {
    name: 'email',
    async send(event: NotificationEvent) {
      const sender = await deps.getSystemEmailSender()
      if (!sender) {
        logger.debug('Email notification skipped: system mail not configured', {
          type: event.type,
        })
        return
      }

      const targets = resolveTargetEmails(event)
      if (targets.length === 0) {
        logger.debug('Email notification skipped: no recipient email', { type: event.type })
        return
      }

      const rendered = renderNotification(event, { webUrl: deps.publicWebUrl })
      await sender.send({
        to: targets.length === 1 ? targets[0] : targets,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
      })
    },
  }
}
