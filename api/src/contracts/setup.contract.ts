import type { LoginRes, User } from '@/entities/user.entity'

export interface SetupReq {
  token: string
  name: string
  username: string
  email: string
  password: string
}

export interface SetupStatusRes {
  needsSetup: boolean
}

export interface ISetupRepo {
  countUsers(): Promise<number>
  withSetupLock<T>(fn: () => Promise<T>): Promise<T>
  createInitialAdmin(data: {
    name: string
    username: string
    email: string
    password: string
  }): Promise<User>
}

export interface ISetupUsecase {
  initSetupTokenIfNeeded(): Promise<string | null>
  getStatus(): Promise<SetupStatusRes>
  setup(req: SetupReq): Promise<LoginRes>
}
