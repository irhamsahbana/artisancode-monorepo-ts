import { createSystemMailRepo } from '@/adapter/secondary/repository/system_mail/system_mail.repo'
import { env } from '@/config/env'
import logger from '@/config/logger'
import type { IEmailSender } from '@/contracts/integration/email.contract'
import type { IWhatsAppProvider } from '@/contracts/integration/whatsapp.contract'
import { getWhatsAppProvider as resolveDefaultWhatsAppProvider } from '@/integrations/whatsapp'
import { createSystemMailUsecase } from '@/modules/system_mail/system_mail.usecase'

import { createEmailChannel } from './channels/email.channel'
import { createWhatsappChannel } from './channels/whatsapp.channel'

import type {
  NotificationChannel,
  NotificationChannelName,
  NotificationEvent,
  Notifier,
} from './notification.types'

export const DEFAULT_NOTIFICATION_ROUTES: Record<
  NotificationEvent['type'],
  NotificationChannelName[]
> = {
  quotation_requested: ['email', 'whatsapp'],
  account_credentials_changed: ['email', 'whatsapp'],
  broadcast_finished: ['email', 'whatsapp'],
}

export interface NotificationDeps {
  getSystemEmailSender?: () => Promise<IEmailSender | null>
  getWhatsAppProvider?: () => Promise<IWhatsAppProvider | null>
  publicWebUrl?: string
  channels?: Partial<Record<NotificationChannelName, NotificationChannel>>
  routes?: Record<NotificationEvent['type'], NotificationChannelName[]>
}

export function createNotifier(deps: NotificationDeps = {}): Notifier {
  const routes = deps.routes ?? DEFAULT_NOTIFICATION_ROUTES
  const cache: Partial<Record<NotificationChannelName, NotificationChannel>> = {
    ...(deps.channels ?? {}),
  }

  const getChannel = (name: NotificationChannelName): NotificationChannel => {
    const existing = cache[name]
    if (existing) return existing

    if (name === 'email') {
      const channel = createEmailChannel({
        getSystemEmailSender:
          deps.getSystemEmailSender ??
          (async () => {
            const systemMail = createSystemMailUsecase(createSystemMailRepo())
            if (!(await systemMail.isConfigured())) return null
            return systemMail.getSender()
          }),
        publicWebUrl: deps.publicWebUrl ?? env.WEB_URL,
      })
      cache.email = channel
      return channel
    }

    const channel = createWhatsappChannel({
      getWhatsAppProvider:
        deps.getWhatsAppProvider ?? (async () => resolveDefaultWhatsAppProvider()),
      publicWebUrl: deps.publicWebUrl ?? env.WEB_URL,
    })
    cache.whatsapp = channel
    return channel
  }

  return {
    async notify(event: NotificationEvent) {
      const targets = routes[event.type] ?? []
      for (const name of targets) {
        try {
          await getChannel(name).send(event)
        } catch (err) {
          logger.warn('Notification channel failed', {
            channel: name,
            type: event.type,
            err: err instanceof Error ? err.message : String(err),
          })
        }
      }
    },
  }
}
