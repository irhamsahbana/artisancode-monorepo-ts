import { AppError, ErrorCode } from '@artisancode/types'
import { describe, expect, it, mock } from 'bun:test'


import type { ISetupRepo } from '@/contracts/setup.contract'
import type { LoginRes, User } from '@/entities/user.entity'
import { InMemorySetupTokenStore } from '@/modules/setup/setup.token-store'
import { createSetupUsecase } from '@/modules/setup/setup.usecase'

function createFakeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user-1',
    roleId: 'role-admin',
    name: 'Admin User',
    username: 'admin',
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

function makeDeps(userCountRef: { value: number }) {
  const tokenStore = new InMemorySetupTokenStore()
  // Simple async mutex to simulate pg_advisory_xact_lock in unit tests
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
      return createFakeUser({
        name: data.name,
        username: data.username,
        email: data.email,
      })
    }),
  }

  const issueSessionFn = mock(async (user: User) => createFakeSession(user))
  const usecase = createSetupUsecase(repo, tokenStore, issueSessionFn)
  return { usecase, repo, tokenStore, issueSessionFn }
}

describe('SetupUsecase', () => {
  it('generates a one-time setup token when database has 0 users and clears it when users exist', async () => {
    const countRef = { value: 0 }
    const { usecase, tokenStore } = makeDeps(countRef)

    const token = await usecase.initSetupTokenIfNeeded()
    expect(token).toBeString()
    expect((token ?? '').length).toBeGreaterThanOrEqual(24)
    expect(tokenStore.hasToken()).toBe(true)
    expect((await usecase.getStatus()).needsSetup).toBe(true)

    countRef.value = 1
    const second = await usecase.initSetupTokenIfNeeded()
    expect(second).toBeNull()
    expect(tokenStore.hasToken()).toBe(false)
    expect((await usecase.getStatus()).needsSetup).toBe(false)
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
        username: 'admin',
        email: 'admin@wika.test',
        password: 'password123',
      })
    } catch (err) {
      caught = err
    }

    expect(caught).toBeInstanceOf(AppError)
    expect((caught as AppError).code).toBe(ErrorCode.UNAUTHORIZED)
    expect(repo.createInitialAdmin).not.toHaveBeenCalled()
  })

  it('completes setup once, clears token, flips status, and rejects second call with CONFLICT', async () => {
    const countRef = { value: 0 }
    const { usecase, tokenStore, issueSessionFn } = makeDeps(countRef)
    const token = await usecase.initSetupTokenIfNeeded()
    if (!token) throw new Error('expected setup token')

    const res = await usecase.setup({
      token,
      name: '  Super Admin  ',
      username: ' Admin ',
      email: ' ADMIN@Wika.Test ',
      password: 'password123',
    })

    expect(res.token).toBe('jwt-token')
    expect(res.email).toBe('admin@wika.test')
    expect(res.username).toBe('admin')
    expect(issueSessionFn).toHaveBeenCalledTimes(1)
    expect(tokenStore.hasToken()).toBe(false)
    expect((await usecase.getStatus()).needsSetup).toBe(false)

    let secondError: unknown
    try {
      await usecase.setup({
        token,
        name: 'Another',
        username: 'another',
        email: 'other@wika.test',
        password: 'password123',
      })
    } catch (err) {
      secondError = err
    }
    expect(secondError).toBeInstanceOf(AppError)
    expect((secondError as AppError).code).toBe(ErrorCode.CONFLICT)
  })

  it('allows only one concurrent setup request to succeed', async () => {
    const countRef = { value: 0 }
    const { usecase, repo } = makeDeps(countRef)
    const token = await usecase.initSetupTokenIfNeeded()
    if (!token) throw new Error('expected setup token')

    const payload = {
      token,
      name: 'Admin',
      username: 'admin',
      email: 'admin@wika.test',
      password: 'password123',
    }

    const results = await Promise.allSettled([usecase.setup(payload), usecase.setup(payload)])
    const fulfilled = results.filter((r) => r.status === 'fulfilled')
    const rejected = results.filter((r) => r.status === 'rejected')

    expect(fulfilled).toHaveLength(1)
    expect(rejected).toHaveLength(1)
    expect(repo.createInitialAdmin).toHaveBeenCalledTimes(1)
  })
})
