import { z } from 'zod'

const smtpFields = {
  smtpHost: z.string().trim().min(1, 'Host SMTP wajib diisi'),
  smtpPort: z.coerce.number().int().min(1, 'Port tidak valid').max(65535),
  smtpSecure: z.boolean(),
  smtpUsername: z.string().trim().min(1, 'Username SMTP wajib diisi'),
  smtpPassword: z.string().min(1, 'Password SMTP wajib diisi'),
  smtpFromEmail: z
    .string()
    .trim()
    .email('Alamat email pengirim tidak valid')
    .optional()
    .or(z.literal('')),
  smtpFromName: z.string().trim().max(100).optional(),
}

export const setupSchema = z.object({
  token: z.string().trim().min(1, 'Setup token is required'),
  name: z.string().trim().min(3, 'Name must be at least 3 characters').max(100),
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  ...smtpFields,
})

export const setupTestMailSchema = z.object({
  token: z.string().trim().min(1, 'Setup token is required'),
  email: z.string().trim().email('Invalid email address'),
  ...smtpFields,
})
