import type { PaginationMetadata } from './common'

export type UserAccountStatus = 'active' | 'inactive' | 'invited'

export type AssignableUserAccountStatus = 'active' | 'inactive'

export interface UserAccount {
  id: string
  roleId: string
  name: string
  email: string
  phone: string
  countryCode: string
  status: UserAccountStatus
  invitedAt?: string | null
  inviteExpiresAt?: string | null
  isProtected: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateUserAccountRes extends UserAccount {
  inviteSent: boolean
}

export interface CreateUserAccountReq {
  name: string
  email: string
  phone: string
  country_code: string
  role_id: string
}

export interface UpdateUserAccountReq {
  name?: string
  email?: string
  phone?: string
  country_code?: string
  role_id?: string
  status?: AssignableUserAccountStatus
}

export interface GetUserAccountReq {
  q?: string
}

export interface UserAccountList {
  items: UserAccount[]
  pagination: PaginationMetadata
}
