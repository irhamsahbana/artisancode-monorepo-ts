import { AppError, ErrorCode } from '@artisancode/types'
import { describe, expect, it, mock } from 'bun:test'

import { decryptSecret, systemMailPasswordContext } from '@/common/encryption'
import type { ISystemMailRepo, SystemMailSettingsRecord } from '@/contracts/system_mail.contract'
import type { TransportFactory } from '@/modules/system_mail/system_mail.transport'
import { createSystemMailUsecase } from '@/modules/system_mail/system_mail.usecase'

function makeFakeRepo() {
  let row: SystemMailSettingsRecord | null = null
  const repo: ISystemMailRepo = {
    get: mock(async () => row),
    upsert: mock(async (data) => {
      row = {
        id: data.id ?? row?.id ?? 'row-1',
        host: data.host,
        port: data.port,
        secure: data.secure,
        username: data.username,
        encryptedPassword: data.encryptedPassword,
        fromAddress: data.fromAddress,
        fromName: data.fromName,
        updatedBy: data.updatedBy ?? null,
        createdAt: row?.createdAt ?? new Date(),
        updatedAt: new Date(),
      }
      return row
    }),
  }
  return { repo, getRow: () => row }
}

describe('SystemMailUsecase', () => {
  it('encrypts SMTP password, omits it from response, and verifies before saving', async () => {
    const { repo, getRow } = makeFakeRepo()
    const verify = mock(async () => true)
    const sendMail = mock(async () => ({}))
    const factory: TransportFactory = () => ({ verify, sendMail })

    const usecase = createSystemMailUsecase(repo, factory)
    const res = await usecase.update(
      {
        host: 'smtp.example.com',
        port: 465,
        secure: true,
        username: 'mailer@example.com',
        password: 'super-secret-password',
        fromName: 'CRM Wika Beton',
      },
      'admin@example.com',
      'user-1',
    )

    expect(verify).toHaveBeenCalledTimes(1)
    expect(res).toEqual({
      host: 'smtp.example.com',
      port: 465,
      secure: true,
      username: 'mailer@example.com',
      fromAddress: 'mailer@example.com',
      fromName: 'CRM Wika Beton',
      hasPassword: true,
    })
    expect('password' in res).toBe(false)
    expect('encryptedPassword' in res).toBe(false)

    const stored = getRow()
    if (!stored) throw new Error('expected stored row')
    expect(stored.encryptedPassword).not.toContain('super-secret-password')
    expect(decryptSecret(stored.encryptedPassword, systemMailPasswordContext(stored.id))).toBe(
      'super-secret-password',
    )
  })

  it('masks password in SMTP verify error and does not persist', async () => {
    const { repo, getRow } = makeFakeRepo()
    const factory: TransportFactory = () => ({
      verify: async () => {
        throw new Error('Auth failed for secret-pass-123')
      },
      sendMail: async () => ({}),
    })

    const usecase = createSystemMailUsecase(repo, factory)
    let caught: unknown
    try {
      await usecase.update(
        {
          host: 'smtp.example.com',
          port: 465,
          secure: true,
          username: 'mailer@example.com',
          password: 'secret-pass-123',
        },
        'admin@example.com',
      )
    } catch (err) {
      caught = err
    }

    expect(caught).toBeInstanceOf(AppError)
    expect((caught as AppError).code).toBe(ErrorCode.VALIDATION_ERROR)
    expect((caught as AppError).message).not.toContain('secret-pass-123')
    expect((caught as AppError).message).toContain('***')
    expect(getRow()).toBeNull()
  })

  it('reuses stored password on blank password when host/username match, but rejects if host changes', async () => {
    const { repo } = makeFakeRepo()
    const factory: TransportFactory = () => ({
      verify: async () => true,
      sendMail: async () => ({}),
    })
    const usecase = createSystemMailUsecase(repo, factory)

    await usecase.update(
      {
        host: 'smtp.example.com',
        port: 465,
        secure: true,
        username: 'mailer@example.com',
        password: 'initial-password',
      },
      'admin@example.com',
    )

    const updated = await usecase.update(
      {
        host: 'SMTP.EXAMPLE.COM',
        port: 587,
        secure: false,
        username: 'Mailer@Example.com',
        fromName: 'Updated Name',
      },
      'admin@example.com',
    )
    expect(updated.port).toBe(587)
    expect(updated.hasPassword).toBe(true)

    let caught: unknown
    try {
      await usecase.update(
        {
          host: 'other-smtp.example.com',
          port: 465,
          secure: true,
          username: 'mailer@example.com',
        },
        'admin@example.com',
      )
    } catch (err) {
      caught = err
    }
    expect(caught).toBeInstanceOf(AppError)
    expect((caught as AppError).code).toBe(ErrorCode.VALIDATION_ERROR)
  })

  it('sends test email to custom recipient or fallback recipient', async () => {
    const { repo } = makeFakeRepo()
    const sent: { to: string }[] = []
    const sendMail = mock(async (opts: { to: string }) => {
      sent.push(opts)
      return {}
    })
    const factory: TransportFactory = () => ({
      verify: async () => true,
      sendMail,
    })
    const usecase = createSystemMailUsecase(repo, factory)

    await usecase.test(
      {
        host: 'smtp.example.com',
        port: 465,
        secure: true,
        username: 'mailer@example.com',
        password: 'pass',
        to: 'target@example.com',
      },
      'fallback@example.com',
    )

    expect(sendMail).toHaveBeenCalledTimes(1)
    expect(sent[0]?.to).toBe('target@example.com')
  })
})
