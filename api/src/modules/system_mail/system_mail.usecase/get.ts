import { env } from '@/config/env'
import type { SystemMailSettings } from '@/contracts/system_mail.contract'

import type { SystemMailUsecaseDeps } from './helpers'

export async function getSystemMailSettings(
  deps: SystemMailUsecaseDeps,
): Promise<SystemMailSettings | null> {
  const row = await deps.repo.get()
  if (row) {
    return {
      host: row.host,
      port: row.port,
      secure: row.secure,
      username: row.username,
      fromAddress: row.fromAddress,
      fromName: row.fromName,
      hasPassword: Boolean(row.encryptedPassword),
    }
  }

  if (env.SMTP.HOST) {
    return {
      host: env.SMTP.HOST,
      port: env.SMTP.PORT,
      secure: env.SMTP.SECURE,
      username: env.SMTP.USER,
      fromAddress: env.SMTP.FROM || env.SMTP.USER,
      fromName: null,
      hasPassword: Boolean(env.SMTP.PASS),
    }
  }

  return null
}
