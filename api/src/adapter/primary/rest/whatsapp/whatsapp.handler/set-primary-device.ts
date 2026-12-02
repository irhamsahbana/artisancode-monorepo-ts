import { AppEnv } from '@artisancode/types'
import { Context } from 'hono'

import { responseSuccess } from '@/common/rest_response'
import { IWhatsappSettingsRepo } from '@/contracts/whatsapp_settings.contract'

export function setPrimaryDeviceHandler(whatsappSettingsRepo: IWhatsappSettingsRepo) {
  return async (c: Context<AppEnv>) => {
    const deviceId = c.req.param('id') ?? ''
    await whatsappSettingsRepo.setDeviceId(deviceId)
    return c.json(responseSuccess(null, 'Device utama diperbarui'))
  }
}
