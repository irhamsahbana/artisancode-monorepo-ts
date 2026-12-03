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
