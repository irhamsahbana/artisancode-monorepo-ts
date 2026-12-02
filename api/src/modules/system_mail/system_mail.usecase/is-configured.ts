import { env } from '@/config/env'

import type { SystemMailUsecaseDeps } from './helpers'

export async function isSystemMailConfigured(deps: SystemMailUsecaseDeps): Promise<boolean> {
  const row = await deps.repo.get()
  if (row && row.encryptedPassword) return true
  return Boolean(env.SMTP.HOST && env.SMTP.PORT)
}
