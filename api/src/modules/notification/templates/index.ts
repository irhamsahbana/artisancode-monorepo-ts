import { renderAccountCredentialsChanged } from './account-credentials-changed'
import { renderBroadcastFinished } from './broadcast-finished'
import { renderQuotationRequested } from './quotation-requested'

import type { NotificationEvent, RenderedNotice } from '../notification.types'

export function renderNotification(
  event: NotificationEvent,
  ctx: { webUrl: string },
): RenderedNotice {
  switch (event.type) {
    case 'quotation_requested':
      return renderQuotationRequested(event, ctx.webUrl)
    case 'account_credentials_changed':
      return renderAccountCredentialsChanged(event, ctx.webUrl)
    case 'broadcast_finished':
      return renderBroadcastFinished(event, ctx.webUrl)
  }
}
