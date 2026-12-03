import { AppError, ErrorCode } from '@artisancode/types'

import { sendInviteEmail } from './send-invite-email'

import type { UserUsecaseDeps } from '../user.usecase'

export async function resendInvite(
  deps: UserUsecaseDeps,
  userId: string,
  invitedByName?: string,
): Promise<{ message: string }> {
  const user = await deps.repo.findById(userId)
  if (!user) {
    throw new AppError(ErrorCode.NOT_FOUND, 'Pengguna tidak ditemukan')
  }

  if (user.status !== 'invited') {
    throw new AppError(ErrorCode.CONFLICT, 'Pengguna sudah mengaktifkan akunnya')
  }

  if (!deps.emailSender) {
    const isConfigured = await deps.systemMailUsecase?.isConfigured()
    if (!isConfigured) {
      throw new AppError(ErrorCode.SERVICE_UNAVAILABLE, 'Layanan email belum dikonfigurasi')
    }
  }

  const invitedAt = new Date()
  await deps.repo.updateInvitedAt(userId, invitedAt)

  const sent = await sendInviteEmail(deps, user, invitedAt, invitedByName)
  if (!sent) {
    throw new AppError(ErrorCode.INTERNAL_ERROR, 'Gagal mengirim ulang email undangan')
  }

  return { message: 'Email undangan berhasil dikirim ulang' }
}
