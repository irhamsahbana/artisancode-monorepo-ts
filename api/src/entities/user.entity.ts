import { PaginationMetadata, PaginationQuery } from './pagination.entity'
import { BaseEntity } from './timestamp.entity'

export type UserStatus = 'active' | 'inactive' | 'invited'

export const UserStatuses: UserStatus[] = ['active', 'inactive', 'invited']

export const AssignableUserStatuses: UserStatus[] = ['active', 'inactive']

export interface CreateUserReq {
  name: string
  email: string
  phone: string
  country_code: string
  role_id: string
  status?: UserStatus
  invited_at?: Date
}

export interface UpdateAccountReq {
  id: string
  name?: string
  email?: string
}

export interface UpdateUserReq {
  id: string
  name?: string
  email?: string
  phone?: string
  country_code?: string
  role_id?: string
  status?: UserStatus
  invited_at?: Date
}

export interface GetUserReq {
  id?: string
  q?: string
  pagination?: PaginationQuery
}

export interface User extends BaseEntity {
  id: string
  roleId: string
  name: string
  email: string
  phone: string
  countryCode: string
  status: UserStatus
  invitedAt?: Date | null
  inviteExpiresAt?: Date | null
  isProtected: boolean
  tokenVersion: number
}

export interface CreateUserRes extends User {
  inviteSent: boolean
}

export interface UserList {
  items: User[]
  pagination: PaginationMetadata
}

export interface LoginRes extends User {
  token: string
  refreshToken: string
  permissions: string[]
}

export interface RefreshTokenReq {
  refresh_token: string
}
