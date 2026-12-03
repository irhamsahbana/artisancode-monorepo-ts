import { env } from '@/config/env'
import logger from '@/config/logger'
import * as Entity from '@/entities/user.entity'
import {
  escapeHtml,
  formatDateId,
  renderMailLayout,
  renderWebLinkHtml,
} from '@/modules/notification'

import { getInviteExpiresAt, INVITE_EXPIRY_DAYS } from '../user.constants'

import type { UserUsecaseDeps } from '../user.usecase'

export async function sendInviteEmail(
  deps: UserUsecaseDeps,
  user: Pick<Entity.User, 'name' | 'email'>,
  invitedAt: Date,
  invitedByName?: string,
): Promise<boolean> {
  const sender =
    deps.emailSender ??
    (deps.systemMailUsecase && (await deps.systemMailUsecase.isConfigured())
      ? await deps.systemMailUsecase.getSender()
      : null)

  if (!sender) {
    return false
  }

  const inviteUrl = `${env.WEB_URL}/login?email=${encodeURIComponent(user.email)}`
  const expiresAt = getInviteExpiresAt('invited', invitedAt) ?? invitedAt
  const expiresLabel = formatDateId(expiresAt)
  const inviter = invitedByName?.trim()
  const intro = inviter
    ? `${inviter} mengundang Anda untuk bergabung ke CRM Wika Beton.`
    : 'Anda telah diundang untuk bergabung ke CRM Wika Beton.'

  const subject = 'Anda diundang ke CRM Wika Beton'
  const text =
    `${intro}\n\n` +
    `Buka tautan berikut untuk masuk menggunakan email Anda (${user.email}) dan kode verifikasi OTP:\n` +
    `${inviteUrl}\n\n` +
    `Undangan ini berlaku selama ${INVITE_EXPIRY_DAYS} hari (hingga ${expiresLabel}).`

  const html = renderMailLayout({
    heading: 'Undangan Bergabung ke CRM Wika Beton',
    bodyHtml:
      `<p>Halo ${escapeHtml(user.name)},</p>` +
      `<p>${escapeHtml(intro)}</p>` +
      `<p>Klik tombol di bawah untuk masuk menggunakan email Anda (<strong>${escapeHtml(user.email)}</strong>) dan kode verifikasi OTP yang akan dikirim ke email Anda:</p>` +
      renderWebLinkHtml(inviteUrl, 'Masuk ke CRM Wika Beton') +
      `<p style="margin:16px 0 0;color:#475569;font-size:13px;">Undangan ini berlaku selama ${INVITE_EXPIRY_DAYS} hari (hingga <strong>${escapeHtml(expiresLabel)}</strong>).</p>` +
      `<p style="margin:8px 0 0;color:#64748b;font-size:12px;word-break:break-all;">Tautan: ${escapeHtml(inviteUrl)}</p>`,
  })

  try {
    await sender.send({
      to: user.email,
      subject,
      text,
      html,
    })
    return true
  } catch (err) {
    logger.error('Failed to send user invitation email', { userId: user.email, err })
    return false
  }
}
