import { AppError, ErrorCode } from '@artisancode/types'

import type { TestSystemMailReq } from '@/contracts/system_mail.contract'

import { verifyAndTestSmtp } from '../system_mail.transport'
import { storedPasswordFor, type SystemMailUsecaseDeps } from './helpers'

export async function testSystemMailSettings(
  deps: SystemMailUsecaseDeps,
  req: TestSystemMailReq,
  fallbackRecipient: string,
): Promise<void> {
  const rawPassword = req.password?.replace(/\s+/g, '') || ''
  const plainPassword = rawPassword || storedPasswordFor(await deps.repo.get(), req)

  if (!plainPassword) {
    throw new AppError(ErrorCode.VALIDATION_ERROR, 'Password SMTP wajib diisi')
  }

  const recipient = req.to?.trim() || fallbackRecipient
  if (!recipient) {
    throw new AppError(ErrorCode.VALIDATION_ERROR, 'Alamat email tujuan uji wajib diisi')
  }

  await verifyAndTestSmtp(
    {
      host: req.host.trim(),
      port: req.port,
      secure: req.secure,
      user: req.username.trim(),
      pass: plainPassword,
    },
    {
      to: recipient,
      fromAddress: req.fromAddress,
      fromName: req.fromName?.trim() || null,
    },
    deps.transportFactory,
  )
}
