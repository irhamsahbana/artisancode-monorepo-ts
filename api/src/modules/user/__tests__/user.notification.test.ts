import { describe, expect, it, mock } from 'bun:test'

import type { IUserRepo } from '@/contracts/user.contract'
import type { User } from '@/entities/user.entity'
import { createFakeNotifier } from '@/modules/notification'
import { createUserUsecase } from '@/modules/user/user.usecase'

function fakeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'u-1',
    roleId: 'r-1',
    name: 'Andi',
    username: 'andi',
    email: 'old@wika.test',
    phone: '628123456789',
    countryCode: '62',
    status: 'active',
    isProtected: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

describe('UserUsecase notification trigger', () => {
  it('fires account_credentials_changed when admin updates user email', async () => {
    const repo = {
      findById: mock(async () => fakeUser()),
      update: mock(async (req) => fakeUser({ email: req.email ?? 'old@wika.test' })),
    } as unknown as IUserRepo

    const { notifier, events } = createFakeNotifier()
    const usecase = createUserUsecase(repo, notifier)

    await usecase.update({ id: 'u-1', email: 'new@wika.test' })
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({
      type: 'account_credentials_changed',
      toEmail: 'new@wika.test',
      previousEmail: 'old@wika.test',
      changedFields: ['email'],
    })
  })

  it('does not fire when email is unchanged', async () => {
    const repo = {
      findById: mock(async () => fakeUser()),
      update: mock(async () => fakeUser({ name: 'Andi Updated' })),
    } as unknown as IUserRepo

    const { notifier, events } = createFakeNotifier()
    const usecase = createUserUsecase(repo, notifier)

    await usecase.update({ id: 'u-1', name: 'Andi Updated' })
    expect(events).toHaveLength(0)
  })
})
