import { AppError, ErrorCode } from '@artisancode/types'

import type { SetupTestMailReq } from '@/contracts/setup.contract'
import { verifyAndTestSmtp } from '@/modules/system_mail/system_mail.transport'

import { resolveSetupDeps, SetupUsecaseDeps } from './helpers'

export async function testSetupMail(deps: SetupUsecaseDeps, req: SetupTestMailReq): Promise<void> {
  const d = resolveSetupDeps(deps)
  const currentCount = await d.repo.countUsers()
  if (currentCount > 0) {
    throw new AppError(ErrorCode.CONFLICT, 'Setup has already been completed')
  }

  if (!d.tokenStore.verifyToken(req.token)) {
    throw new AppError(ErrorCode.UNAUTHORIZED, 'Invalid setup token')
  }

  const cleanSmtpPassword = req.smtpPassword?.replace(/\s+/g, '') || ''
  await verifyAndTestSmtp(
    {
      host: req.smtpHost.trim(),
      port: req.smtpPort,
      secure: req.smtpSecure,
      user: req.smtpUsername.trim(),
      pass: cleanSmtpPassword,
    },
    {
      to: req.email.trim().toLowerCase(),
      fromName: req.smtpFromName?.trim() || null,
      fromAddress: req.smtpFromEmail?.trim() || null,
    },
    d.transportFactory,
  )
}
