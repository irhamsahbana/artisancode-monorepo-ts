export interface WhatsappSettings {
  id: string
  deviceId: string | null
  createdAt: Date
  updatedAt: Date
}

export interface IWhatsappSettingsRepo {
  find(): Promise<WhatsappSettings | null>
  setDeviceId(deviceId: string | null): Promise<WhatsappSettings>
}
