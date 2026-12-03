import { AppError, ErrorCode } from '@artisancode/types'
import { describe, expect, it, mock } from 'bun:test'

import type { EmailOtpRecord, IAuthTokenRepo } from '@/contracts/auth.contract'
import type { ITransactor } from '@/contracts/integration'
import type { IEmailSender } from '@/contracts/integration/email.contract'
import type { ISystemMailUsecase } from '@/contracts/system_mail.contract'
import type { IUserRepo } from '@/contracts/user.contract'
import type { LoginRes, User } from '@/entities/user.entity'
import { createAuthUsecase } from '@/modules/auth/auth.usecase'
import type { Notifier } from '@/modules/notification'

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user-1',
    roleId: 'role-1',
    name: 'Andi',
    email: 'andi@wika.test',
    phone: '8123456789',
    countryCode: '62',
    status: 'active',
    isProtected: false,
    tokenVersion: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

function makeHarness(opts: { user?: User | null; mailConfigured?: boolean } = {}) {
  const otps: EmailOtpRecord[] = []
  let seq = 0

  const tokenRepo: IAuthTokenRepo = {
    createOtp: mock(async (data) => {
      for (const o of otps) {
        if (o.email === data.email && o.purpose === data.purpose && !o.consumedAt) {
          o.consumedAt = new Date()
        }
      }
      otps.push({
        id: `otp-${++seq}`,
        email: data.email,
        purpose: data.purpose,
        codeHash: data.codeHash,
        attempts: 0,
        pendingData: data.pendingData ?? null,
        expiresAt: data.expiresAt,
        consumedAt: null,
        createdAt: new Date(),
      })
    }),
    findRecentOtp: mock(async (email, purpose) => {
      const match = [...otps].reverse().find((o) => o.email === email && o.purpose === purpose)
      return match ? { createdAt: match.createdAt } : null
    }),
    findActiveOtp: mock(async (email, purpose) => {
      const now = new Date()
      return (
        [...otps]
          .reverse()
          .find(
            (o) =>
              o.email === email &&
              o.purpose === purpose &&
              o.consumedAt === null &&
              o.expiresAt > now,
          ) ?? null
      )
    }),
    claimOtpAttempt: mock(async (id) => {
      const otp = otps.find((o) => o.id === id)
      if (!otp || otp.attempts >= 5 || otp.consumedAt !== null || otp.expiresAt <= new Date()) {
        return false
      }
      otp.attempts += 1
      return true
    }),
    consumeOtp: mock(async (id) => {
      const otp = otps.find((o) => o.id === id)
      if (!otp || otp.consumedAt !== null || otp.expiresAt <= new Date()) {
        return false
      }
      otp.consumedAt = new Date()
      return true
    }),
    invalidateOtps: mock(async (email, purpose) => {
      for (const o of otps) {
        if (o.email === email && o.purpose === purpose && !o.consumedAt) {
          o.consumedAt = new Date()
        }
      }
    }),
  }

  const extraUsers: User[] = []
  const user = opts.user === undefined ? makeUser() : opts.user
  const allUsers = () => [user, ...extraUsers].filter((u): u is User => Boolean(u))
  const userRepo = {
    findById: mock(async (id: string) => allUsers().find((u) => u.id === id) ?? null),
    findByEmailForLogin: mock(
      async (email: string) =>
        allUsers().find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null,
    ),
    updateEmailAndBumpTokenVersion: mock(async (id: string, email: string) => {
      const target = allUsers().find((u) => u.id === id)
      if (!target) return null
      target.email = email
      target.tokenVersion = (target.tokenVersion ?? 0) + 1
      return { ...target }
    }),
    activateUser: mock(async (id: string) => {
      const target = allUsers().find((u) => u.id === id && u.status === 'invited')
      if (!target) return null
      target.status = 'active'
      return { ...target }
    }),
  } as unknown as IUserRepo

  const transactor: ITransactor = {
    withinTransaction: async <T>(fn: () => Promise<T>) => fn(),
  }
  const notifier = {
    notify: mock(async () => {}),
  } as unknown as Notifier

  const sentEmails: { to: string; subject: string; text: string; html: string }[] = []
  const emailSender: IEmailSender = {
    send: mock(async (msg) => {
      sentEmails.push(msg)
    }),
  }
  const systemMailUsecase = {
    isConfigured: mock(async () => opts.mailConfigured ?? true),
    getSender: mock(async () => emailSender),
  } as unknown as ISystemMailUsecase

  const issueSessionFn = mock(
    async (u: User): Promise<LoginRes> => ({
      ...u,
      token: 'jwt-access',
      refreshToken: 'jwt-refresh',
      permissions: ['customers.view'],
    }),
  )

  const cooldowns = new Map<string, number>()
  const usecase = createAuthUsecase({
    userRepo,
    tokenRepo,
    systemMailUsecase,
    emailSender,
    issueSessionFn,
    transactor,
    notifier,
    cooldowns,
  })

  return {
    usecase,
    otps,
    sentEmails,
    cooldowns,
    issueSessionFn,
    tokenRepo,
    userRepo,
    extraUsers,
    notifier,
  }
}

function extractCode(text: string): string {
  const m = text.match(/\b(\d{6})\b/)
  if (!m) throw new Error(`No 6-digit code in email: ${text}`)
  return m[1]
}

describe('AuthUsecase (Passwordless Email OTP)', () => {
  it('returns generic success for unknown or inactive email and sends nothing', async () => {
    const unknown = makeHarness({ user: null })
    const res1 = await unknown.usecase.requestLoginCode({ email: 'nobody@wika.test' })
    await new Promise((r) => setTimeout(r, 10))
    expect(res1).toEqual({ sent: true, retryAfterSeconds: 60 })
    expect(unknown.sentEmails).toHaveLength(0)
    expect(unknown.otps).toHaveLength(0)

    const inactive = makeHarness({ user: makeUser({ status: 'inactive' }) })
    const res2 = await inactive.usecase.requestLoginCode({ email: 'andi@wika.test' })
    await new Promise((r) => setTimeout(r, 10))
    expect(res2).toEqual({ sent: true, retryAfterSeconds: 60 })
    expect(inactive.sentEmails).toHaveLength(0)
    expect(inactive.otps).toHaveLength(0)
  })

  it('enforces 60s resend cooldown', async () => {
    const h = makeHarness()
    await h.usecase.requestLoginCode({ email: 'andi@wika.test' })

    await expect(h.usecase.requestLoginCode({ email: 'andi@wika.test' })).rejects.toMatchObject({
      code: ErrorCode.TOO_MANY_REQUESTS,
    })
  })

  it('stores hashed code, invalidates older OTP on new request, and sends Indonesian email', async () => {
    const h = makeHarness()
    await h.usecase.requestLoginCode({ email: 'andi@wika.test' })
    await new Promise((r) => setTimeout(r, 10))

    expect(h.sentEmails).toHaveLength(1)
    expect(h.sentEmails[0].subject).toBe('Kode masuk CRM Wika Beton')
    const firstCode = extractCode(h.sentEmails[0].text)
    expect(h.otps[0].codeHash).not.toBe(firstCode)
    expect(h.otps[0].codeHash).toMatch(/^[a-f0-9]{64}$/)

    // Bypass cooldown to request a second code
    h.cooldowns.clear()
    h.otps[0].createdAt = new Date(Date.now() - 120_000)
    await h.usecase.requestLoginCode({ email: 'andi@wika.test' })
    await new Promise((r) => setTimeout(r, 10))

    expect(h.otps[0].consumedAt).not.toBeNull()
    const secondCode = extractCode(h.sentEmails[1].text)

    // Old code must no longer work
    await expect(
      h.usecase.verifyLoginCode({ email: 'andi@wika.test', code: firstCode }),
    ).rejects.toMatchObject({ code: ErrorCode.VALIDATION_ERROR })

    // New code succeeds
    const session = await h.usecase.verifyLoginCode({ email: 'andi@wika.test', code: secondCode })
    expect(session.token).toBe('jwt-access')
    expect(session.refreshToken).toBe('jwt-refresh')
  })

  it('burns attempts on wrong code and locks after 5 attempts', async () => {
    const h = makeHarness()
    await h.usecase.requestLoginCode({ email: 'andi@wika.test' })
    await new Promise((r) => setTimeout(r, 10))
    const realCode = extractCode(h.sentEmails[0].text)
    const wrongCode = realCode === '000000' ? '111111' : '000000'

    for (let i = 0; i < 5; i++) {
      await expect(
        h.usecase.verifyLoginCode({ email: 'andi@wika.test', code: wrongCode }),
      ).rejects.toBeInstanceOf(AppError)
    }

    expect(h.otps[0].attempts).toBe(5)
    // 6th attempt even with real code is rejected because attempts cap (5) reached
    await expect(
      h.usecase.verifyLoginCode({ email: 'andi@wika.test', code: realCode }),
    ).rejects.toMatchObject({ code: ErrorCode.VALIDATION_ERROR })
  })

  it('rejects expired and reused codes', async () => {
    const h = makeHarness()
    await h.usecase.requestLoginCode({ email: 'andi@wika.test' })
    await new Promise((r) => setTimeout(r, 10))
    const code = extractCode(h.sentEmails[0].text)

    // Expire OTP
    h.otps[0].expiresAt = new Date(Date.now() - 1000)
    await expect(
      h.usecase.verifyLoginCode({ email: 'andi@wika.test', code }),
    ).rejects.toMatchObject({ code: ErrorCode.VALIDATION_ERROR })

    // Unexpire, verify once -> succeeds, second verify -> rejected (reused)
    h.otps[0].expiresAt = new Date(Date.now() + 60_000)
    const session = await h.usecase.verifyLoginCode({ email: 'andi@wika.test', code })
    expect(session.token).toBe('jwt-access')

    await expect(
      h.usecase.verifyLoginCode({ email: 'andi@wika.test', code }),
    ).rejects.toMatchObject({ code: ErrorCode.VALIDATION_ERROR })
  })
})

describe('AuthUsecase (Email Change OTP)', () => {
  it('rejects email change when new email is already taken', async () => {
    const h = makeHarness()
    h.extraUsers.push(makeUser({ id: 'user-2', email: 'taken@wika.test' }))

    await expect(
      h.usecase.requestEmailChange('user-1', { newEmail: 'taken@wika.test' }),
    ).rejects.toMatchObject({ code: ErrorCode.CONFLICT })
    expect(h.sentEmails).toHaveLength(0)
  })

  it('rejects wrong verification code and burns attempt', async () => {
    const h = makeHarness()
    await h.usecase.requestEmailChange('user-1', { newEmail: 'new@wika.test' })
    await new Promise((r) => setTimeout(r, 10))

    expect(h.sentEmails).toHaveLength(1)
    expect(h.sentEmails[0].to).toBe('new@wika.test')
    expect(h.sentEmails[0].subject).toBe('Konfirmasi email baru CRM Wika Beton')
    const realCode = extractCode(h.sentEmails[0].text)
    const wrongCode = realCode === '000000' ? '111111' : '000000'

    await expect(
      h.usecase.verifyEmailChange('user-1', { newEmail: 'new@wika.test', code: wrongCode }),
    ).rejects.toMatchObject({ code: ErrorCode.VALIDATION_ERROR })
    expect(h.otps[0].attempts).toBe(1)
  })

  it('updates email, bumps tokenVersion to invalidate old sessions, and issues new session', async () => {
    const h = makeHarness()
    await h.usecase.requestEmailChange('user-1', { newEmail: 'new@wika.test' })
    await new Promise((r) => setTimeout(r, 10))
    const code = extractCode(h.sentEmails[0].text)

    const session = await h.usecase.verifyEmailChange('user-1', {
      newEmail: 'new@wika.test',
      code,
    })

    expect(session.email).toBe('new@wika.test')
    expect(session.tokenVersion).toBe(1)
    expect(h.otps[0].consumedAt).not.toBeNull()
    expect(h.notifier.notify).toHaveBeenCalledTimes(1)
  })
})

describe('AuthUsecase invited users', () => {
  it('sends login OTP to valid invited user and activates account on verify', async () => {
    const invitedUser = makeUser({ status: 'invited', invitedAt: new Date() })
    const h = makeHarness({ user: invitedUser })

    const res = await h.usecase.requestLoginCode({ email: 'andi@wika.test' })
    expect(res).toEqual({ sent: true, retryAfterSeconds: 60 })
    await new Promise((r) => setTimeout(r, 10))
    expect(h.sentEmails).toHaveLength(1)

    const code = extractCode(h.sentEmails[0].text)
    const session = await h.usecase.verifyLoginCode({ email: 'andi@wika.test', code })
    expect(session.status).toBe('active')
    expect(h.userRepo.activateUser).toHaveBeenCalledWith('user-1')
  })

  it('does not send login OTP when invite is expired and rejects verify', async () => {
    const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000)
    const expiredUser = makeUser({ status: 'invited', invitedAt: eightDaysAgo })
    const h = makeHarness({ user: expiredUser })

    const res = await h.usecase.requestLoginCode({ email: 'andi@wika.test' })
    expect(res).toEqual({ sent: true, retryAfterSeconds: 60 })
    await new Promise((r) => setTimeout(r, 10))
    expect(h.sentEmails).toHaveLength(0)

    await h.tokenRepo.createOtp({
      email: 'andi@wika.test',
      purpose: 'login',
      codeHash: 'deadbeef',
      expiresAt: new Date(Date.now() + 60_000),
    })
    await expect(
      h.usecase.verifyLoginCode({ email: 'andi@wika.test', code: '123456' }),
    ).rejects.toMatchObject({ code: ErrorCode.VALIDATION_ERROR })
    expect(h.userRepo.activateUser).not.toHaveBeenCalled()
  })
})
