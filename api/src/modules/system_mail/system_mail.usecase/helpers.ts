import { decryptSecret, systemMailPasswordContext } from '@/common/encryption'
import type {
  ISystemMailRepo,
  SystemMailSettingsRecord,
  UpsertSystemMailReq,
} from '@/contracts/system_mail.contract'

import type { TransportFactory } from '../system_mail.transport'

export interface SystemMailUsecaseDeps {
  repo: ISystemMailRepo
  transportFactory?: TransportFactory
}

/**
 * Reuse stored password only when host and username still match (case-insensitive)
 * so changing the SMTP host or account cannot accidentally send the old password to a new server.
 */
export function storedPasswordFor(
  existing: SystemMailSettingsRecord | null,
  req: Pick<UpsertSystemMailReq, 'host' | 'username'>,
): string | null {
  if (!existing || !existing.encryptedPassword) return null
  if (
    existing.host.trim().toLowerCase() !== req.host.trim().toLowerCase() ||
    existing.username.trim().toLowerCase() !== req.username.trim().toLowerCase()
  ) {
    return null
  }
  return decryptSecret(existing.encryptedPassword, systemMailPasswordContext(existing.id))
}
