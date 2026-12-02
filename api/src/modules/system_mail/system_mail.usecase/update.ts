import crypto from 'node:crypto'

import { AppError, ErrorCode } from '@artisancode/types'

import { encryptSecret, systemMailPasswordContext } from '@/common/encryption'
import type { SystemMailSettings, UpsertSystemMailReq } from '@/contracts/system_mail.contract'

import { resolveFromAddress, verifySmtp } from '../system_mail.transport'
import { storedPasswordFor, type SystemMailUsecaseDeps } from './helpers'

export async function updateSystemMailSettings(
  deps: SystemMailUsecaseDeps,
  req: UpsertSystemMailReq,
  _adminEmail: string,
  adminUserId?: string,
): Promise<SystemMailSettings> {
  const existing = await deps.repo.get()
  const rawPassword = req.password?.replace(/\s+/g, '') || ''

  const rowId = existing?.id ?? crypto.randomUUID()
  let plainPassword: string
  let encryptedPassword: string

  if (rawPassword) {
    plainPassword = rawPassword
    encryptedPassword = encryptSecret(plainPassword, systemMailPasswordContext(rowId))
  } else {
    const reused = storedPasswordFor(existing, req)
    if (!reused || !existing) {
      throw new AppError(ErrorCode.VALIDATION_ERROR, 'Password SMTP wajib diisi')
    }
    plainPassword = reused
    encryptedPassword = existing.encryptedPassword
  }

  const host = req.host.trim()
  const username = req.username.trim()
  const fromAddress = resolveFromAddress(req.fromAddress, username)
  const fromName = req.fromName?.trim() || null

  await verifySmtp(
    {
      host,
      port: req.port,
      secure: req.secure,
      user: username,
      pass: plainPassword,
    },
    deps.transportFactory,
  )

  const saved = await deps.repo.upsert({
    id: rowId,
    host,
    port: req.port,
    secure: req.secure,
    username,
    encryptedPassword,
    fromAddress,
    fromName,
    updatedBy: adminUserId ?? null,
  })

  return {
    host: saved.host,
    port: saved.port,
    secure: saved.secure,
    username: saved.username,
    fromAddress: saved.fromAddress,
    fromName: saved.fromName,
    hasPassword: Boolean(saved.encryptedPassword),
  }
}
