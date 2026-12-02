import type { IEmailSender } from './integration/email.contract'

export interface SystemMailSettings {
  host: string
  port: number
  secure: boolean
  username: string
  fromAddress: string
  fromName: string | null
  hasPassword: boolean
}

export interface SystemMailSettingsRecord {
  id: string
  host: string
  port: number
  secure: boolean
  username: string
  encryptedPassword: string
  fromAddress: string
  fromName: string | null
  updatedBy: string | null
  createdAt: Date
  updatedAt: Date
}

export interface UpsertSystemMailReq {
  host: string
  port: number
  secure: boolean
  username: string
  password?: string
  fromAddress?: string | null
  fromName?: string | null
}

export interface TestSystemMailReq {
  host: string
  port: number
  secure: boolean
  username: string
  password?: string
  fromAddress?: string | null
  fromName?: string | null
  to?: string
}

export interface ISystemMailRepo {
  get(): Promise<SystemMailSettingsRecord | null>
  upsert(data: {
    id?: string
    host: string
    port: number
    secure: boolean
    username: string
    encryptedPassword: string
    fromAddress: string
    fromName: string | null
    updatedBy?: string | null
  }): Promise<SystemMailSettingsRecord>
}

export interface ISystemMailUsecase {
  get(): Promise<SystemMailSettings | null>
  update(
    req: UpsertSystemMailReq,
    adminEmail: string,
    adminUserId?: string,
  ): Promise<SystemMailSettings>
  test(req: TestSystemMailReq, fallbackRecipient: string): Promise<void>
  isConfigured(): Promise<boolean>
  getSender(): Promise<IEmailSender>
}
