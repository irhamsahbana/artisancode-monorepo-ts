import { escapeHtml, renderMailLayout, renderWebLinkHtml } from '../notification.layout'

import type { NotificationEvent, RenderedNotice } from '../notification.types'

type QuotationRequestedEvent = Extract<NotificationEvent, { type: 'quotation_requested' }>

export function renderQuotationRequested(
  event: QuotationRequestedEvent,
  webUrl: string,
): RenderedNotice {
  const subject = `Permintaan Penawaran Baru — ${event.customerName}`
  const url = `${webUrl}/quotations`
  const emailLine = event.email ? `Email: ${event.email}\n` : ''
  const msgLine = event.message ? `Catatan: ${event.message}\n` : ''

  const text =
    `Permintaan penawaran (RFQ) baru telah diterima.\n\n` +
    `Pelanggan: ${event.customerName}\n` +
    `Kontak: ${event.contactName}\n` +
    `Telepon: ${event.phone}\n` +
    emailLine +
    `Jumlah item: ${event.itemCount}\n` +
    msgLine +
    `\nLihat daftar penawaran: ${url}`

  const bodyHtml = `
    <p style="margin:0 0 12px;">Permintaan penawaran (RFQ) baru telah masuk melalui formulir publik:</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px;">
      <tr><td style="padding:4px 0;color:#475569;width:130px;">Pelanggan</td><td style="padding:4px 0;font-weight:600;">${escapeHtml(event.customerName)}</td></tr>
      <tr><td style="padding:4px 0;color:#475569;">Kontak</td><td style="padding:4px 0;">${escapeHtml(event.contactName)}</td></tr>
      <tr><td style="padding:4px 0;color:#475569;">Telepon</td><td style="padding:4px 0;">${escapeHtml(event.phone)}</td></tr>
      ${event.email ? `<tr><td style="padding:4px 0;color:#475569;">Email</td><td style="padding:4px 0;">${escapeHtml(event.email)}</td></tr>` : ''}
      <tr><td style="padding:4px 0;color:#475569;">Jumlah Item</td><td style="padding:4px 0;">${event.itemCount}</td></tr>
      ${event.message ? `<tr><td style="padding:4px 0;color:#475569;vertical-align:top;">Catatan</td><td style="padding:4px 0;">${escapeHtml(event.message)}</td></tr>` : ''}
    </table>
    ${renderWebLinkHtml(url, 'Buka Daftar Penawaran')}
  `

  const whatsappText =
    `*[CRM Wika Beton] Permintaan Penawaran Baru*\n` +
    `Pelanggan: ${event.customerName}\n` +
    `Kontak: ${event.contactName} (${event.phone})\n` +
    `Jumlah item: ${event.itemCount}\n` +
    `Detail: ${url}`

  return {
    subject,
    text,
    html: renderMailLayout({ heading: 'Permintaan Penawaran Baru', bodyHtml }),
    whatsappText,
  }
}
