import { AppError, ErrorCode } from '@artisancode/types'

import { encryptSecret, systemMailPasswordContext } from '@/common/encryption'
import type { SetupReq } from '@/contracts/setup.contract'
import type { LoginRes } from '@/entities/user.entity'
import { resolveFromAddress, verifySmtp } from '@/modules/system_mail/system_mail.transport'

import { resolveSetupDeps, SetupUsecaseDeps } from './helpers'

export async function completeSetup(deps: SetupUsecaseDeps, req: SetupReq): Promise<LoginRes> {
  const d = resolveSetupDeps(deps)
  const currentCount = await d.repo.countUsers()
  if (currentCount > 0) {
    throw new AppError(ErrorCode.CONFLICT, 'Setup has already been completed')
  }

  if (!d.tokenStore.verifyToken(req.token)) {
    throw new AppError(ErrorCode.UNAUTHORIZED, 'Invalid setup token')
  }

  const cleanSmtpPassword = req.smtpPassword?.replace(/\s+/g, '') || ''
  const adminEmail = req.email.trim().toLowerCase()
  const smtpHost = req.smtpHost.trim()
  const smtpUsername = req.smtpUsername.trim()
  const fromAddress = resolveFromAddress(req.smtpFromEmail, smtpUsername)
  const fromName = req.smtpFromName?.trim() || null

  // Verify SMTP connection before acquiring the lock or writing anything; if it fails,
  // nothing is stored and the setup token remains valid.
  await verifySmtp(
    {
      host: smtpHost,
      port: req.smtpPort,
      secure: req.smtpSecure,
      user: smtpUsername,
      pass: cleanSmtpPassword,
    },
    d.transportFactory,
  )

  const systemMailId = Bun.randomUUIDv7()
  const encryptedPassword = encryptSecret(
    cleanSmtpPassword,
    systemMailPasswordContext(systemMailId),
  )

  const session = await d.repo.withSetupLock(async () => {
    const lockedCount = await d.repo.countUsers()
    if (lockedCount > 0 || !d.tokenStore.hasToken()) {
      throw new AppError(ErrorCode.CONFLICT, 'Setup has already been completed')
    }

    const user = await d.repo.createInitialAdmin({
      name: req.name.trim(),
      email: adminEmail,
      password: req.password,
      systemMail: {
        id: systemMailId,
        host: smtpHost,
        port: req.smtpPort,
        secure: req.smtpSecure,
        username: smtpUsername,
        encryptedPassword,
        fromAddress,
        fromName,
      },
    })

    return await d.issueSessionFn(user)
  })

  // Clear only after the transaction commits so a rollback keeps the setup token usable.
  d.tokenStore.clearToken()

  return session
}
