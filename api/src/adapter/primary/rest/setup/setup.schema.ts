import { z } from 'zod'

export const setupSchema = z.object({
  token: z.string().trim().min(1, 'Setup token is required'),
  name: z.string().trim().min(3, 'Name must be at least 3 characters').max(100),
  username: z.string().trim().min(3, 'Username must be at least 3 characters').max(50),
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
})
