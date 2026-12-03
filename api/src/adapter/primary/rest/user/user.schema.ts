import { z } from 'zod'

import { UserStatuses } from '@/entities/user.entity'

export const createUserSchema = z.object({
  name: z.string().min(3).max(100),
  email: z.email(),
  phone: z.string().max(20),
  country_code: z.string().min(1).max(4),
  role_id: z.uuid(),
  status: z.enum(UserStatuses as [string, ...string[]]).optional(),
})

export const updateUserSchema = z.object({
  name: z.string().min(3).max(100).optional(),
  email: z.email().optional(),
  phone: z.string().max(20).optional(),
  country_code: z.string().min(1).max(4).optional(),
  role_id: z.uuid().optional(),
  status: z.enum(UserStatuses as [string, ...string[]]).optional(),
})

export const refreshTokenSchema = z.object({
  refresh_token: z.string().min(1),
})

export const updateAccountSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.email().optional(),
})

export const getUserListSchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  per_page: z.coerce.number().int().min(1).max(100).optional(),
  q: z.string().optional(),
})
