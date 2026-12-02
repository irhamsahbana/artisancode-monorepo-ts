import {
  escapeHtml,
  formatDateId,
  renderMailLayout,
  renderWebLinkHtml,
} from '../notification.layout'

import type { NotificationEvent, RenderedNotice } from '../notification.types'

type CredentialsChangedEvent = Extract<NotificationEvent, { type: 'account_credentials_changed' }>

export function renderAccountCredentialsChanged(
  event: CredentialsChangedEvent,
  webUrl: string,
): RenderedNotice {
  const changedLabels = event.changedFields.map((f) => (f === 'email' ? 'email' : 'password'))
  const what = changedLabels.join(' dan ')
  const subject = `Perubahan Kredensial Akun CRM Wika`
  const when = formatDateId(event.changedAt)
  const url = `${webUrl}/settings/account`

  const text =
    `Halo ${event.userName},\n\n` +
    `Informasi ${what} pada akun CRM Wika Anda telah diperbarui pada ${when}.\n` +
    `Email saat ini: ${event.toEmail}\n` +
    (event.previousEmail ? `Email sebelumnya: ${event.previousEmail}\n` : '') +
    `\nJika Anda tidak melakukan perubahan ini, segera hubungi administrator.\n` +
    `Pengaturan akun: ${url}`

  const bodyHtml = `
    <p style="margin:0 0 12px;">Halo <strong>${escapeHtml(event.userName)}</strong>,</p>
    <p style="margin:0 0 12px;">Informasi <strong>${escapeHtml(what)}</strong> pada akun CRM Wika Anda telah diperbarui pada ${escapeHtml(when)}.</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px;">
      <tr><td style="padding:4px 0;color:#475569;width:150px;">Email Saat Ini</td><td style="padding:4px 0;font-weight:600;">${escapeHtml(event.toEmail)}</td></tr>
      ${event.previousEmail ? `<tr><td style="padding:4px 0;color:#475569;">Email Sebelumnya</td><td style="padding:4px 0;">${escapeHtml(event.previousEmail)}</td></tr>` : ''}
    </table>
    <p style="margin:12px 0 0;color:#b91c1c;">Jika Anda tidak melakukan perubahan ini, segera hubungi administrator sistem.</p>
    ${renderWebLinkHtml(url, 'Buka Pengaturan Akun')}
  `

  const whatsappText =
    `*[CRM Wika] Perubahan Kredensial Akun*\n` +
    `Halo ${event.userName}, ${what} akun Anda diperbarui pada ${when}.\n` +
    `Jika bukan Anda yang melakukan perubahan ini, segera hubungi administrator.`

  return {
    subject,
    text,
    html: renderMailLayout({ heading: 'Perubahan Kredensial Akun', bodyHtml }),
    whatsappText,
  }
}
