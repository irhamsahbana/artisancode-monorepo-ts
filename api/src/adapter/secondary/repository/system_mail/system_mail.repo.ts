import { withSpan } from '@artisancode/observability'

import type { ISystemMailRepo } from '@/contracts/system_mail.contract'

import { getSystemMail } from './system_mail.repo/get'
import { upsertSystemMail } from './system_mail.repo/upsert'

export function createSystemMailRepo(): ISystemMailRepo {
  return {
    get: () => withSpan('SystemMailRepo.get', () => getSystemMail()),
    upsert: (data) => withSpan('SystemMailRepo.upsert', () => upsertSystemMail(data)),
  }
}

export default createSystemMailRepo
