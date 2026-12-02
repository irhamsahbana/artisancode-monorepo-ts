import { withSpan } from '@artisancode/observability'

import type { ISystemMailRepo, ISystemMailUsecase } from '@/contracts/system_mail.contract'

import { getSystemMailSettings } from './system_mail.usecase/get'
import { getSystemMailSender } from './system_mail.usecase/get-sender'
import { isSystemMailConfigured } from './system_mail.usecase/is-configured'
import { testSystemMailSettings } from './system_mail.usecase/test'
import { updateSystemMailSettings } from './system_mail.usecase/update'

import type { TransportFactory } from './system_mail.transport'
import type { SystemMailUsecaseDeps } from './system_mail.usecase/helpers'

export function createSystemMailUsecase(
  repo: ISystemMailRepo,
  transportFactory?: TransportFactory,
): ISystemMailUsecase {
  const deps: SystemMailUsecaseDeps = { repo, transportFactory }

  return {
    get: () => withSpan('SystemMailUsecase.get', () => getSystemMailSettings(deps)),
    update: (req, adminEmail, adminUserId) =>
      withSpan('SystemMailUsecase.update', () =>
        updateSystemMailSettings(deps, req, adminEmail, adminUserId),
      ),
    test: (req, fallbackRecipient) =>
      withSpan('SystemMailUsecase.test', () =>
        testSystemMailSettings(deps, req, fallbackRecipient),
      ),
    isConfigured: () =>
      withSpan('SystemMailUsecase.isConfigured', () => isSystemMailConfigured(deps)),
    getSender: () => withSpan('SystemMailUsecase.getSender', () => getSystemMailSender(deps)),
  }
}

export default createSystemMailUsecase
