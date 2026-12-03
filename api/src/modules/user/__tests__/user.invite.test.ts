import { AppError, ErrorCode } from '@artisancode/types'
import { describe, expect, it, mock } from 'bun:test'

import type { IEmailSender } from '@/contracts/integration/email.contract'
import type { ISystemMailUsecase } from '@/contracts/system_mail.contract'
import type { IUserRepo } from '@/contracts/user.contract'
import type { CreateUserReq, User } from '@/entities/user.entity'
import { createFakeNotifier } from '@/modules/notification'
import { createUserUsecase } from '@/modules/user/user.usecase'

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'u-1',
    roleId: 'r-1',
    name: 'Budi',
    email: 'budi@wika.test',
    phone: '8123456789',
    countryCode: '62',
    status: 'invited',
    invitedAt: new Date(),
    isProtected: false,
    tokenVersion: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

function makeUsecase(
  opts: {
    user?: User | null
    sendError?: Error
    mailConfigured?: boolean
  } = {},
) {
  let createdReq: CreateUserReq | null = null
  const sentEmails: { to: string; subject: string; text: string; html: string }[] = []

  const repo = {
    checkExistingUser: mock(async () => false),
    create: mock(async (req: CreateUserReq) => {
      createdReq = req
      return makeUser({
        name: req.name,
        email: req.email,
        status: req.status ?? 'invited',
        invitedAt: req.invited_at ?? new Date(),
      })
    }),
    findById: mock(async () => (opts.user === undefined ? makeUser() : opts.user)),
    update: mock(async (req) => makeUser({ ...req })),
    updateInvitedAt: mock(async () => {}),
  } as unknown as IUserRepo

  const emailSender: IEmailSender = {
    send: mock(async (msg) => {
      if (opts.sendError) throw opts.sendError
      sentEmails.push(msg)
    }),
  }

  const systemMailUsecase = {
    isConfigured: mock(async () => opts.mailConfigured ?? true),
    getSender: mock(async () => emailSender),
  } as unknown as ISystemMailUsecase

  const { notifier } = createFakeNotifier()
  const usecase = createUserUsecase(repo, notifier, {
    systemMailUsecase,
    emailSender: opts.mailConfigured === false ? undefined : emailSender,
  })

  return {
    usecase,
    repo,
    sentEmails,
    getCreatedReq: () => createdReq,
  }
}

describe('UserUsecase invitations', () => {
  it('creates user with status invited and sends invite email after commit', async () => {
    const h = makeUsecase()

    const res = await h.usecase.create(
      {
        name: 'Budi',
        email: 'budi@wika.test',
        phone: '8123456789',
        country_code: '62',
        role_id: 'r-1',
      },
      'Admin Wika',
    )

    expect(res.status).toBe('invited')
    expect(res.inviteSent).toBe(true)
    expect(h.getCreatedReq()?.status).toBe('invited')
    expect(h.getCreatedReq()?.invited_at).toBeInstanceOf(Date)
    expect(h.sentEmails).toHaveLength(1)
    expect(h.sentEmails[0].to).toBe('budi@wika.test')
    expect(h.sentEmails[0].subject).toBe('Anda diundang ke CRM Wika Beton')
    expect(h.sentEmails[0].text).toContain('Admin Wika')
    expect(h.sentEmails[0].text).toContain('/login?email=budi%40wika.test')
  })

  it('keeps created user when sending invite email fails and returns inviteSent=false', async () => {
    const h = makeUsecase({ sendError: new Error('SMTP down') })

    const res = await h.usecase.create({
      name: 'Budi',
      email: 'budi@wika.test',
      phone: '8123456789',
      country_code: '62',
      role_id: 'r-1',
    })

    expect(res.id).toBe('u-1')
    expect(res.status).toBe('invited')
    expect(res.inviteSent).toBe(false)
    expect(h.repo.create).toHaveBeenCalledTimes(1)
  })

  it('resends invite for invited user and resets invitedAt', async () => {
    const h = makeUsecase({ user: makeUser({ status: 'invited' }) })

    const res = await h.usecase.resendInvite('u-1', 'Admin Wika')
    expect(res.message).toBe('Email undangan berhasil dikirim ulang')
    expect(h.repo.updateInvitedAt).toHaveBeenCalledTimes(1)
    expect(h.sentEmails).toHaveLength(1)
  })

  it('rejects resendInvite for non-invited users with CONFLICT', async () => {
    const h = makeUsecase({ user: makeUser({ status: 'active' }) })

    await expect(h.usecase.resendInvite('u-1')).rejects.toBeInstanceOf(AppError)
    await expect(h.usecase.resendInvite('u-1')).rejects.toMatchObject({
      code: ErrorCode.CONFLICT,
    })
    expect(h.repo.updateInvitedAt).not.toHaveBeenCalled()
  })

  it('rejects manual status change to invited in update', async () => {
    const h = makeUsecase({ user: makeUser({ status: 'active' }) })

    await expect(h.usecase.update({ id: 'u-1', status: 'invited' })).rejects.toMatchObject({
      code: ErrorCode.VALIDATION_ERROR,
    })
    expect(h.repo.update).not.toHaveBeenCalled()
  })

  it('resends invite when editing email of an invited user', async () => {
    const h = makeUsecase({ user: makeUser({ status: 'invited', email: 'old@wika.test' }) })

    await h.usecase.update({ id: 'u-1', email: 'new@wika.test' }, 'Admin Wika')
    expect(h.repo.update).toHaveBeenCalledTimes(1)
    expect(h.sentEmails).toHaveLength(1)
    expect(h.sentEmails[0].to).toBe('new@wika.test')
  })
})
