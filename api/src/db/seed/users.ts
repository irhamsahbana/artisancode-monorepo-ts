import crypto from 'crypto'

import { normalizePhoneDigits } from '@artisancode/phone'
import { eq } from 'drizzle-orm'

import { hashPassword } from '@/common/encryption'

import * as schema from '../schema'
import { db } from './client'

const { users } = schema

export interface SeededUserCredential {
  name: string
  email: string
  phone: string
  role: string
  password: string
}

function generateRandomPassword(length = 12): string {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = crypto.randomBytes(length)
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars[bytes[i] % chars.length]
  }
  return result
}

interface SeedUserConfig {
  seedKey: string
  name: string
  email: string
  rawPhone: string
  countryCode: string
  isProtected?: boolean
}

export const SEED_USERS: SeedUserConfig[] = [
  {
    seedKey: 'IRHAM',
    name: 'Irham',
    email: 'irham@wika.demo',
    rawPhone: '82188449289',
    countryCode: '62',
    isProtected: true,
  },
  {
    seedKey: 'FAHRI',
    name: 'Fahri',
    email: 'fahri@wika.demo',
    rawPhone: '85224377879',
    countryCode: '62',
    isProtected: true,
  },
  {
    seedKey: 'ADMIN',
    name: 'Administrator',
    email: 'admin@wika.demo',
    rawPhone: '',
    countryCode: '62',
    isProtected: true,
  },
]

export async function seedUsers(roleId: string): Promise<SeededUserCredential[]> {
  const credentials: SeededUserCredential[] = []

  // Clear phone on pre-existing generic admin so it does not conflict with Irham's phone
  const existingAdmin = await db.query.users.findFirst({
    where: (t, { eq: eqOp }) => eqOp(t.email, 'admin@wika.demo'),
  })
  if (existingAdmin && existingAdmin.phone === '82188449289') {
    await db.update(users).set({ phone: '' }).where(eq(users.id, existingAdmin.id))
  }

  for (const userConfig of SEED_USERS) {
    // Fixed password via SEED_PASSWORD_<KEY> (e.g. SEED_PASSWORD_FAHRI) so re-seeding
    // keeps it; falls back to a random one that is printed at the end of the seed run.
    const rawPassword =
      process.env[`SEED_PASSWORD_${userConfig.seedKey}`] || generateRandomPassword(12)
    const hashedPassword = await hashPassword(rawPassword)

    const normalizedPhone = userConfig.rawPhone
      ? normalizePhoneDigits(userConfig.rawPhone, userConfig.countryCode)
      : ''

    const existing = await db.query.users.findFirst({
      where: (t, { eq: eqOp, or: orOp }) =>
        orOp(
          eqOp(t.email, userConfig.email),
          ...(userConfig.seedKey === 'FAHRI' ? [eqOp(t.email, 'amri@wika.demo')] : []),
          ...(normalizedPhone ? [eqOp(t.phone, normalizedPhone)] : []),
        ),
    })

    if (existing) {
      console.log(`  user updated: ${userConfig.name} (${userConfig.email})`)
      await db
        .update(users)
        .set({
          name: userConfig.name,
          email: userConfig.email,
          password: hashedPassword,
          phone: normalizedPhone,
          countryCode: userConfig.countryCode,
          roleId,
          status: 'active',
          isProtected: userConfig.isProtected ?? true,
        })
        .where(eq(users.id, existing.id))
    } else {
      await db.insert(users).values({
        roleId,
        name: userConfig.name,
        email: userConfig.email,
        password: hashedPassword,
        phone: normalizedPhone,
        countryCode: userConfig.countryCode,
        status: 'active',
        isProtected: userConfig.isProtected ?? true,
      })
      console.log(
        `  user created: ${userConfig.name} (${userConfig.email}, phone: ${userConfig.countryCode}${normalizedPhone})`,
      )
    }

    credentials.push({
      name: userConfig.name,
      email: userConfig.email,
      phone: normalizedPhone ? `+${userConfig.countryCode} ${normalizedPhone}` : '-',
      role: 'Admin',
      password: rawPassword,
    })
  }

  return credentials
}

export async function upsertAdminUser(roleId: string): Promise<SeededUserCredential[]> {
  return seedUsers(roleId)
}
