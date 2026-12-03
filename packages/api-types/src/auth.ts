import type { Permission } from './role'

export interface User {
  id: string
  name: string
  email: string
  permissions: Permission[]
}

export interface RequestLoginCodeReq {
  email: string
}

export interface RequestLoginCodeRes {
  sent: boolean
  retryAfterSeconds: number
}

export interface VerifyLoginCodeReq {
  email: string
  code: string
}

export interface RequestEmailChangeReq {
  new_email: string
}

export interface VerifyEmailChangeReq {
  new_email: string
  code: string
}

export interface LoginRes {
  user: User
  token: string
  refreshToken: string
}

export interface UpdateAccountReq {
  name: string
}
