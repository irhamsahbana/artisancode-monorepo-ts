import { createEmailSender } from '@/adapter/secondary/smtp'
import type { IEmailSender } from '@/contracts/integration/email.contract'

import type { SystemMailUsecaseDeps } from './helpers'

export async function getSystemMailSender(deps: SystemMailUsecaseDeps): Promise<IEmailSender> {
  return createEmailSender(deps.repo)
}
