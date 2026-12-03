import { PaginationMetadata, PaginationQuery } from './pagination.entity'
import { BaseEntity } from './timestamp.entity'

export type UserStatus = 'active' | 'inactive'

export const UserStatuses: UserStatus[] = ['active', 'inactive']

export interface CreateUserReq {
  name: string
  email: string
  phone: string
  country_code: string
  role_id: string
  status?: UserStatus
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
  isProtected: boolean
  tokenVersion?: number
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
