import { withSpan } from '@artisancode/observability'

import type { IWhatsappSettingsRepo } from '@/contracts/whatsapp_settings.contract'

import { findWhatsappSettings } from './whatsapp_settings.repo/find'
import { setWhatsappDeviceId } from './whatsapp_settings.repo/set-device-id'

export function createWhatsappSettingsRepo(): IWhatsappSettingsRepo {
  return {
    find: () => withSpan('WhatsappSettingsRepo.find', () => findWhatsappSettings()),
    setDeviceId: (deviceId) =>
      withSpan('WhatsappSettingsRepo.setDeviceId', () => setWhatsappDeviceId(deviceId)),
  }
}

export default createWhatsappSettingsRepo
