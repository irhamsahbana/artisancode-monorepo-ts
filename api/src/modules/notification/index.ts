export { createNotifier, DEFAULT_NOTIFICATION_ROUTES } from './notification.usecase'
export type { NotificationDeps } from './notification.usecase'
export { createEmailChannel } from './channels/email.channel'
export { createWhatsappChannel } from './channels/whatsapp.channel'
export { createFakeNotifier } from './notification.fake'
export { renderNotification } from './templates'
export {
  escapeHtml,
  formatDateId,
  renderMailLayout,
  renderWebLinkHtml,
} from './notification.layout'
export type {
  NotificationChannel,
  NotificationChannelName,
  NotificationEvent,
  NotificationRecipient,
  Notifier,
  RenderedNotice,
} from './notification.types'
