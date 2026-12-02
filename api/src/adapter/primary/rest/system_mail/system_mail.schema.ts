import { z } from 'zod'

export const upsertSystemMailSchema = z.object({
  host: z.string().trim().min(1, 'Host SMTP wajib diisi'),
  port: z.coerce.number().int().min(1).max(65535),
  secure: z.boolean(),
  username: z.string().trim().min(1, 'Username SMTP wajib diisi'),
  password: z.string().optional(),
  from_address: z
    .string()
    .trim()
    .email('Alamat email pengirim tidak valid')
    .optional()
    .or(z.literal('')),
  from_name: z.string().trim().max(100).optional(),
})

export const testSystemMailSchema = z.object({
  host: z.string().trim().min(1, 'Host SMTP wajib diisi'),
  port: z.coerce.number().int().min(1).max(65535),
  secure: z.boolean(),
  username: z.string().trim().min(1, 'Username SMTP wajib diisi'),
  password: z.string().optional(),
  from_address: z
    .string()
    .trim()
    .email('Alamat email pengirim tidak valid')
    .optional()
    .or(z.literal('')),
  from_name: z.string().trim().max(100).optional(),
  to: z.string().trim().email('Alamat email tujuan tidak valid').optional().or(z.literal('')),
})
