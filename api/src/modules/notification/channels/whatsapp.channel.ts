import logger from '@/config/logger'
import type { IWhatsAppProvider } from '@/contracts/integration/whatsapp.contract'

import { renderNotification } from '../templates'

import type { NotificationChannel, NotificationEvent } from '../notification.types'

export interface WhatsappChannelDeps {
  getWhatsAppProvider: () => Promise<IWhatsAppProvider | null>
  publicWebUrl: string
}

function resolveTargetPhones(event: NotificationEvent): string[] {
  switch (event.type) {
    case 'quotation_requested':
      return [...new Set(event.recipients.map((r) => r.phone?.trim() ?? '').filter(Boolean))]
    case 'account_credentials_changed':
      return event.phone?.trim() ? [event.phone.trim()] : []
    case 'broadcast_finished':
      return event.phone?.trim() ? [event.phone.trim()] : []
  }
}

export function createWhatsappChannel(deps: WhatsappChannelDeps): NotificationChannel {
  return {
    name: 'whatsapp',
    async send(event: NotificationEvent) {
      const provider = await deps.getWhatsAppProvider()
      if (!provider) {
        logger.debug('WhatsApp notification skipped: provider not connected', {
          type: event.type,
        })
        return
      }

      const devices = await provider.listDevices()
      if (!devices.some((d) => d.isConnected && d.isLoggedIn)) {
        logger.debug('WhatsApp notification skipped: device not connected', {
          type: event.type,
        })
        return
      }

      const phones = resolveTargetPhones(event)
      if (phones.length === 0) {
        logger.debug('WhatsApp notification skipped: no recipient phone', { type: event.type })
        return
      }

      const rendered = renderNotification(event, { webUrl: deps.publicWebUrl })
      for (const phone of phones) {
        await provider.sendTextMessage({ to: phone, message: rendered.whatsappText })
      }
    },
  }
}
