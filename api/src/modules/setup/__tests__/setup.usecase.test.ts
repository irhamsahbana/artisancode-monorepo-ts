import { AppError, ErrorCode } from '@artisancode/types'
import { describe, expect, it, mock } from 'bun:test'

import { setupSchema } from '@/adapter/primary/rest/setup/setup.schema'
import { decryptSecret, systemMailPasswordContext } from '@/common/encryption'
import type { ISetupRepo } from '@/contracts/setup.contract'
import type { ISystemMailRepo, SystemMailSettingsRecord } from '@/contracts/system_mail.contract'
import type { LoginRes, User } from '@/entities/user.entity'
import { InMemorySetupTokenStore } from '@/modules/setup/setup.token-store'
import { createSetupUsecase } from '@/modules/setup/setup.usecase'
import type { TransportFactory } from '@/modules/system_mail/system_mail.transport'

function createFakeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user-1',
    roleId: 'role-admin',
    name: 'Admin User',
    email: 'admin@wika.test',
    phone: '',
    countryCode: '62',
    status: 'active',
    isProtected: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

function createFakeSession(user: User): LoginRes {
  return {
    ...user,
    token: 'jwt-token',
    refreshToken: 'refresh-token',
    permissions: ['users.view'],
  }
}

const validSmtp = {
  smtpHost: 'smtp.gmail.com',
  smtpPort: 465,
  smtpSecure: true,
  smtpUsername: 'mailer@wika.test',
  smtpPassword: 'app-password-1234',
  smtpFromEmail: '',
  smtpFromName: 'CRM Wika',
}

function makeDeps(
  userCountRef: { value: number },
  opts: { verifySucceeds?: boolean; sendSucceeds?: boolean } = {},
) {
  const tokenStore = new InMemorySetupTokenStore()
  let storedMail: SystemMailSettingsRecord | null = null
  let lockChain = Promise.resolve()

  const repo: ISetupRepo = {
    countUsers: mock(async () => userCountRef.value),
    withSetupLock: async <T>(fn: () => Promise<T>): Promise<T> => {
      const prev = lockChain
      let release!: () => void
      lockChain = new Promise<void>((resolve) => {
        release = resolve
      })
      await prev
      try {
        return await fn()
      } finally {
        release()
      }
    },
    createInitialAdmin: mock(async (data) => {
      userCountRef.value += 1
      if (data.systemMail) {
        storedMail = {
          id: data.systemMail.id,
          host: data.systemMail.host,
          port: data.systemMail.port,
          secure: data.systemMail.secure,
          username: data.systemMail.username,
          encryptedPassword: data.systemMail.encryptedPassword,
          fromAddress: data.systemMail.fromAddress,
          fromName: data.systemMail.fromName,
          updatedBy: 'user-1',
          createdAt: new Date(),
          updatedAt: new Date(),
        }
      }
      return createFakeUser({
        name: data.name,
        email: data.email,
      })
    }),
  }

  const systemMailRepo: ISystemMailRepo = {
    get: mock(async () => storedMail),
    upsert: mock(async (d) => {
      storedMail = {
        id: d.id ?? 'mail-1',
        host: d.host,
        port: d.port,
        secure: d.secure,
        username: d.username,
        encryptedPassword: d.encryptedPassword,
        fromAddress: d.fromAddress,
        fromName: d.fromName,
        updatedBy: d.updatedBy ?? null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
      return storedMail
    }),
  }

  const verify = mock(async () => {
    if (opts.verifySucceeds === false) throw new Error('SMTP auth failed')
    return true
  })
  const sendMail = mock(async (_mailOptions: { to: string }) => {
    if (opts.sendSucceeds === false) throw new Error('SMTP send failed')
    return {}
  })
  const transportFactory: TransportFactory = () => ({ verify, sendMail })

  const issueSessionFn = mock(async (user: User) => createFakeSession(user))
  const usecase = createSetupUsecase(
    repo,
    tokenStore,
    issueSessionFn,
    systemMailRepo,
    transportFactory,
  )
  return {
    usecase,
    repo,
    tokenStore,
    issueSessionFn,
    systemMailRepo,
    getStoredMail: () => storedMail,
    verify,
    sendMail,
  }
}

describe('SetupUsecase', () => {
  it('rejects setup request without SMTP fields at REST schema', () => {
    const parsed = setupSchema.safeParse({
      token: 'setup-token-123',
      name: 'Admin',
      email: 'admin@wika.test',
      password: 'password123',
    })
    expect(parsed.success).toBe(false)
  })

  it('generates a one-time setup token when database has 0 users and clears it when users exist', async () => {
    const countRef = { value: 0 }
    const { usecase, tokenStore } = makeDeps(countRef)

    const token = await usecase.initSetupTokenIfNeeded()
    expect(token).toBeString()
    expect((token ?? '').length).toBeGreaterThanOrEqual(24)
    expect(tokenStore.hasToken()).toBe(true)
    expect(await usecase.getStatus()).toEqual({ needsSetup: true, hasSystemMail: false })

    countRef.value = 1
    const second = await usecase.initSetupTokenIfNeeded()
    expect(second).toBeNull()
    expect(tokenStore.hasToken()).toBe(false)
    expect(await usecase.getStatus()).toEqual({ needsSetup: false, hasSystemMail: false })
  })

  it('rejects invalid setup token with UNAUTHORIZED', async () => {
    const countRef = { value: 0 }
    const { usecase, repo } = makeDeps(countRef)
    await usecase.initSetupTokenIfNeeded()

    let caught: unknown
    try {
      await usecase.setup({
        token: 'wrong-token',
        name: 'Admin',
        email: 'admin@wika.test',
        password: 'password123',
        ...validSmtp,
      })
    } catch (err) {
      caught = err
    }

    expect(caught).toBeInstanceOf(AppError)
    expect((caught as AppError).code).toBe(ErrorCode.UNAUTHORIZED)
    expect(repo.createInitialAdmin).not.toHaveBeenCalled()
  })

  it('stores nothing and keeps token valid when SMTP verification fails', async () => {
    const countRef = { value: 0 }
    const { usecase, repo, tokenStore, getStoredMail } = makeDeps(countRef, {
      verifySucceeds: false,
    })
    const token = await usecase.initSetupTokenIfNeeded()
    if (!token) throw new Error('expected setup token')

    let caught: unknown
    try {
      await usecase.setup({
        token,
        name: 'Admin',
        email: 'admin@wika.test',
        password: 'password123',
        ...validSmtp,
      })
    } catch (err) {
      caught = err
    }

    expect(caught).toBeInstanceOf(AppError)
    expect((caught as AppError).code).toBe(ErrorCode.VALIDATION_ERROR)
    expect(repo.createInitialAdmin).not.toHaveBeenCalled()
    expect(getStoredMail()).toBeNull()
    expect(tokenStore.hasToken()).toBe(true)
    expect(tokenStore.verifyToken(token)).toBe(true)
  })

  it('completes setup once, creates admin + encrypted system mail, clears token, and rejects second call', async () => {
    const countRef = { value: 0 }
    const { usecase, tokenStore, issueSessionFn, getStoredMail, verify, sendMail } =
      makeDeps(countRef)
    const token = await usecase.initSetupTokenIfNeeded()
    if (!token) throw new Error('expected setup token')

    const res = await usecase.setup({
      token,
      name: '  Super Admin  ',
      email: ' ADMIN@Wika.Test ',
      password: 'password123',
      ...validSmtp,
    })

    expect(res.token).toBe('jwt-token')
    expect(res.email).toBe('admin@wika.test')
    expect(verify).toHaveBeenCalledTimes(1)
    expect(sendMail).not.toHaveBeenCalled()
    expect(issueSessionFn).toHaveBeenCalledTimes(1)
    expect(tokenStore.hasToken()).toBe(false)
    expect(await usecase.getStatus()).toEqual({ needsSetup: false, hasSystemMail: true })

    const mail = getStoredMail()
    if (!mail) throw new Error('expected stored system mail')
    expect(mail.fromAddress).toBe('mailer@wika.test')
    expect(mail.encryptedPassword).not.toBe('app-password-1234')
    expect(decryptSecret(mail.encryptedPassword, systemMailPasswordContext(mail.id))).toBe(
      'app-password-1234',
    )

    let secondError: unknown
    try {
      await usecase.setup({
        token,
        name: 'Another',
        email: 'other@wika.test',
        password: 'password123',
        ...validSmtp,
      })
    } catch (err) {
      secondError = err
    }
    expect(secondError).toBeInstanceOf(AppError)
    expect((secondError as AppError).code).toBe(ErrorCode.CONFLICT)
  })

  it('testMail sends test email with valid token while pending, and rejects bad token or after setup', async () => {
    const countRef = { value: 0 }
    const { usecase, sendMail } = makeDeps(countRef)
    const token = await usecase.initSetupTokenIfNeeded()
    if (!token) throw new Error('expected setup token')

    await expect(
      usecase.testMail({ token: 'bad-token', email: 'admin@wika.test', ...validSmtp }),
    ).rejects.toMatchObject({ code: ErrorCode.UNAUTHORIZED })

    await usecase.testMail({ token, email: ' ADMIN@Wika.Test ', ...validSmtp })
    expect(sendMail).toHaveBeenCalledTimes(1)
    expect(sendMail.mock.calls[0]?.[0]?.to).toBe('admin@wika.test')

    await usecase.setup({
      token,
      name: 'Admin',
      email: 'admin@wika.test',
      password: 'password123',
      ...validSmtp,
    })

    await expect(
      usecase.testMail({ token, email: 'admin@wika.test', ...validSmtp }),
    ).rejects.toMatchObject({ code: ErrorCode.CONFLICT })
  })

  it('allows only one concurrent setup request to succeed', async () => {
    const countRef = { value: 0 }
    const { usecase, repo } = makeDeps(countRef)
    const token = await usecase.initSetupTokenIfNeeded()
    if (!token) throw new Error('expected setup token')

    const payload = {
      token,
      name: 'Admin',
      email: 'admin@wika.test',
      password: 'password123',
      ...validSmtp,
    }

    const results = await Promise.allSettled([usecase.setup(payload), usecase.setup(payload)])
    const fulfilled = results.filter((r) => r.status === 'fulfilled')
    const rejected = results.filter((r) => r.status === 'rejected')

    expect(fulfilled).toHaveLength(1)
    expect(rejected).toHaveLength(1)
    expect(repo.createInitialAdmin).toHaveBeenCalledTimes(1)
  })
})
