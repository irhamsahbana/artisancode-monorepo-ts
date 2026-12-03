import { AppError, ErrorCode } from '@artisancode/types'
import nodemailer from 'nodemailer'
import { z } from 'zod'

export interface SmtpConfig {
  host: string
  port: number
  secure: boolean
  user: string
  pass: string
}

export interface TestMailRecipient {
  to: string
  fromName?: string | null
  fromAddress?: string | null
}

export type TransportFactory = (config: SmtpConfig) => {
  verify(): Promise<unknown>
  sendMail(mailOptions: {
    from: string | { name: string; address: string }
    to: string
    subject: string
    text: string
    html: string
  }): Promise<unknown>
}

export const defaultTransportFactory: TransportFactory = (config) =>
  nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
  })

const emailCheck = z.string().email()

export function maskPassword(text: string, pass: string): string {
  if (!pass) return text
  return text.split(pass).join('***')
}

export function resolveFromAddress(
  fromAddress: string | null | undefined,
  username: string,
): string {
  const candidate = fromAddress?.trim() || ''
  if (candidate) {
    if (!emailCheck.safeParse(candidate).success) {
      throw new AppError(ErrorCode.VALIDATION_ERROR, 'Alamat email pengirim tidak valid')
    }
    return candidate
  }
  const user = username.trim()
  if (emailCheck.safeParse(user).success) {
    return user
  }
  throw new AppError(
    ErrorCode.VALIDATION_ERROR,
    'Alamat email pengirim wajib diisi jika username bukan alamat email',
  )
}

export async function verifySmtp(
  config: SmtpConfig,
  transportFactory: TransportFactory = defaultTransportFactory,
): Promise<void> {
  const transport = transportFactory(config)
  try {
    await transport.verify()
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err)
    throw new AppError(
      ErrorCode.VALIDATION_ERROR,
      `Koneksi SMTP gagal: ${maskPassword(raw, config.pass)}`,
    )
  }
}

export async function verifyAndTestSmtp(
  config: SmtpConfig,
  testMail: TestMailRecipient,
  transportFactory: TransportFactory = defaultTransportFactory,
): Promise<void> {
  const transport = transportFactory(config)
  try {
    await transport.verify()
    const fromAddr = resolveFromAddress(testMail.fromAddress, config.user)
    const from = testMail.fromName ? { name: testMail.fromName, address: fromAddr } : fromAddr

    await transport.sendMail({
      from,
      to: testMail.to,
      subject: 'CRM Wika Beton — Uji Koneksi Email Sistem',
      text: 'Email uji ini dikirim dari pengaturan Email Sistem CRM Wika Beton untuk memverifikasi konfigurasi SMTP.',
      html: '<p>Email uji ini dikirim dari pengaturan <strong>Email Sistem CRM Wika Beton</strong> untuk memverifikasi konfigurasi SMTP.</p>',
    })
  } catch (err) {
    if (err instanceof AppError) throw err
    const raw = err instanceof Error ? err.message : String(err)
    throw new AppError(
      ErrorCode.VALIDATION_ERROR,
      `Uji pengiriman email gagal: ${maskPassword(raw, config.pass)}`,
    )
  }
}
