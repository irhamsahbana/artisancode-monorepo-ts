import { z } from 'zod'

export const requestLoginCodeSchema = z.object({
  email: z.string().trim().email('Alamat email tidak valid'),
})

export const verifyCodeSchema = z.object({
  email: z.string().trim().email('Alamat email tidak valid'),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Kode verifikasi harus 6 digit'),
})

export const requestEmailChangeSchema = z.object({
  new_email: z.string().trim().email('Alamat email tidak valid'),
})

export const verifyEmailChangeSchema = z.object({
  new_email: z.string().trim().email('Alamat email tidak valid'),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Kode verifikasi harus 6 digit'),
})
