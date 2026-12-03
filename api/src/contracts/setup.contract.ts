import type { LoginRes, User } from '@/entities/user.entity'

export interface SetupReq {
  token: string
  name: string
  email: string
  password: string
  smtpHost: string
  smtpPort: number
  smtpSecure: boolean
  smtpUsername: string
  smtpPassword: string
  smtpFromEmail?: string | null
  smtpFromName?: string | null
}

export interface SetupTestMailReq {
  token: string
  email: string
  smtpHost: string
  smtpPort: number
  smtpSecure: boolean
  smtpUsername: string
  smtpPassword: string
  smtpFromEmail?: string | null
  smtpFromName?: string | null
}

export interface SetupStatusRes {
  needsSetup: boolean
  hasSystemMail: boolean
}

export interface ISetupRepo {
  countUsers(): Promise<number>
  withSetupLock<T>(fn: () => Promise<T>): Promise<T>
  createInitialAdmin(data: {
    name: string
    email: string
    password: string
    systemMail?: {
      id: string
      host: string
      port: number
      secure: boolean
      username: string
      encryptedPassword: string
      fromAddress: string
      fromName: string | null
    }
  }): Promise<User>
}

export interface ISetupUsecase {
  initSetupTokenIfNeeded(): Promise<string | null>
  getStatus(): Promise<SetupStatusRes>
  setup(req: SetupReq): Promise<LoginRes>
  testMail(req: SetupTestMailReq): Promise<void>
}
