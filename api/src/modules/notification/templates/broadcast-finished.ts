import {
  escapeHtml,
  formatDateId,
  renderMailLayout,
  renderWebLinkHtml,
} from '../notification.layout'

import type { NotificationEvent, RenderedNotice } from '../notification.types'

type BroadcastFinishedEvent = Extract<NotificationEvent, { type: 'broadcast_finished' }>

export function renderBroadcastFinished(
  event: BroadcastFinishedEvent,
  webUrl: string,
): RenderedNotice {
  const hasFailures = event.failedCount > 0
  const subject = hasFailures
    ? `Broadcast Selesai (${event.failedCount} Gagal) — ${event.templateName}`
    : `Broadcast Selesai — ${event.templateName}`
  const when = formatDateId(event.finishedAt)
  const url = `${webUrl}/broadcasts`

  const statusNote = hasFailures
    ? `Terdapat ${event.failedCount} pesan yang gagal dikirim. Silakan periksa log broadcast untuk detailnya.`
    : `Semua pesan berhasil dikirim.`

  const text =
    `Halo ${event.userName},\n\n` +
    `Pengiriman broadcast "${event.templateName}" telah selesai pada ${when}.\n\n` +
    `Total penerima: ${event.totalCount}\n` +
    `Berhasil terkirim: ${event.sentCount}\n` +
    `Gagal terkirim: ${event.failedCount}\n\n` +
    `${statusNote}\n` +
    `Lihat log broadcast: ${url}`

  const bodyHtml = `
    <p style="margin:0 0 12px;">Halo <strong>${escapeHtml(event.userName)}</strong>,</p>
    <p style="margin:0 0 12px;">Pengiriman broadcast <strong>${escapeHtml(event.templateName)}</strong> telah selesai pada ${escapeHtml(when)}.</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px;">
      <tr><td style="padding:4px 0;color:#475569;width:150px;">Total Penerima</td><td style="padding:4px 0;font-weight:600;">${event.totalCount}</td></tr>
      <tr><td style="padding:4px 0;color:#475569;">Berhasil Terkirim</td><td style="padding:4px 0;color:#15803d;font-weight:600;">${event.sentCount}</td></tr>
      <tr><td style="padding:4px 0;color:#475569;">Gagal Terkirim</td><td style="padding:4px 0;color:${hasFailures ? '#b91c1c' : '#0f172a'};font-weight:600;">${event.failedCount}</td></tr>
    </table>
    <p style="margin:12px 0 0;${hasFailures ? 'color:#b91c1c;font-weight:600;' : ''}">${escapeHtml(statusNote)}</p>
    ${renderWebLinkHtml(url, 'Lihat Log Broadcast')}
  `

  const whatsappText =
    `*[CRM Wika Beton] Broadcast Selesai*\n` +
    `Template: ${event.templateName}\n` +
    `Terkirim: ${event.sentCount}/${event.totalCount}\n` +
    `Gagal: ${event.failedCount}\n` +
    statusNote

  return {
    subject,
    text,
    html: renderMailLayout({ heading: 'Broadcast Selesai', bodyHtml }),
    whatsappText,
  }
}
