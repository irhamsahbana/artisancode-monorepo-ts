import crypto from 'node:crypto'

import { AppError, ErrorCode } from '@artisancode/types'

import { createAuthTokenRepo } from '@/adapter/secondary/repository/auth/auth_token.repo'
import { createSystemMailRepo } from '@/adapter/secondary/repository/system_mail/system_mail.repo'
import { createUserRepo } from '@/adapter/secondary/repository/user/user.repo'
import { transactor as defaultTransactor } from '@/common/executor'
import { env } from '@/config/env'
import logger from '@/config/logger'
import type { EmailOtpRecord, IAuthTokenRepo } from '@/contracts/auth.contract'
import type { ITransactor } from '@/contracts/integration'
import type { IEmailSender } from '@/contracts/integration/email.contract'
import type { ISystemMailUsecase } from '@/contracts/system_mail.contract'
import type { IUserRepo } from '@/contracts/user.contract'
import type { OtpPendingData, OtpPurpose } from '@/db/schema/tables/email_otp'
import { createNotifier, escapeHtml, type Notifier, renderMailLayout } from '@/modules/notification'
import { createSystemMailUsecase } from '@/modules/system_mail/system_mail.usecase'
import { issueSession } from '@/modules/user/user.usecase/issue-session'

export interface AuthUsecaseDeps {
  userRepo?: IUserRepo
  tokenRepo?: IAuthTokenRepo
  systemMailUsecase?: ISystemMailUsecase
  emailSender?: IEmailSender
  issueSessionFn?: typeof issueSession
  transactor?: ITransactor
  cooldowns?: Map<string, number>
  notifier?: Notifier
}

export interface ResolvedAuthDeps {
  userRepo: IUserRepo
  tokenRepo: IAuthTokenRepo
  systemMailUsecase: ISystemMailUsecase
  emailSender?: IEmailSender
  issueSessionFn: typeof issueSession
  transactor: ITransactor
  cooldowns: Map<string, number>
  notifier: Notifier
}

export function resolveAuthDeps(deps: AuthUsecaseDeps = {}): ResolvedAuthDeps {
  return {
    userRepo: deps.userRepo ?? createUserRepo(),
    tokenRepo: deps.tokenRepo ?? createAuthTokenRepo(),
    systemMailUsecase: deps.systemMailUsecase ?? createSystemMailUsecase(createSystemMailRepo()),
    emailSender: deps.emailSender,
    issueSessionFn: deps.issueSessionFn ?? issueSession,
    transactor: deps.transactor ?? defaultTransactor,
    cooldowns: deps.cooldowns ?? new Map<string, number>(),
    notifier: deps.notifier ?? createNotifier(),
  }
}

export const INVALID_CODE_MESSAGE = 'Kode verifikasi tidak valid atau sudah kedaluwarsa'

export function hashCode(email: string, code: string): string {
  return crypto.createHmac('sha256', env.JWT.SECRET).update(`${email}:${code}`).digest('hex')
}

export function invalidCode(): AppError {
  return new AppError(ErrorCode.VALIDATION_ERROR, INVALID_CODE_MESSAGE)
}

export function isDeleted(user: object): boolean {
  return Boolean((user as { deletedAt?: Date | null }).deletedAt)
}

export async function checkCooldown(
  deps: ResolvedAuthDeps,
  email: string,
  purpose: OtpPurpose,
): Promise<void> {
  const cooldownKey = `${email}:${purpose}`
  const recentOtp = await deps.tokenRepo.findRecentOtp(email, purpose)
  const lastTime = Math.max(
    deps.cooldowns.get(cooldownKey) ?? 0,
    recentOtp?.createdAt.getTime() ?? 0,
  )
  const elapsed = Date.now() - lastTime
  if (elapsed < 60_000) {
    const retryAfterSeconds = Math.max(1, Math.ceil((60_000 - elapsed) / 1000))
    throw new AppError(ErrorCode.TOO_MANY_REQUESTS, 'Tunggu sebentar sebelum meminta kode baru.', {
      data: { retry_after_seconds: retryAfterSeconds },
    })
  }
  const now = Date.now()
  // ponytail: per-process map covers unknown emails (no OTP row); prune so it stays small
  for (const [key, at] of deps.cooldowns) if (now - at >= 60_000) deps.cooldowns.delete(key)
  deps.cooldowns.set(cooldownKey, now)
}

export async function assertMailConfigured(deps: ResolvedAuthDeps): Promise<void> {
  if (!(await deps.systemMailUsecase.isConfigured())) {
    throw new AppError(
      ErrorCode.SERVICE_UNAVAILABLE,
      'Layanan email belum dikonfigurasi. Tidak tersedia saat ini.',
    )
  }
}

/** Spends one attempt before comparing, so parallel guesses cannot exceed the cap. */
export async function claimAndCompare(
  deps: ResolvedAuthDeps,
  otp: EmailOtpRecord | null,
  email: string,
  code: string,
): Promise<void> {
  if (!otp || !(await deps.tokenRepo.claimOtpAttempt(otp.id))) throw invalidCode()
  const expected = Buffer.from(hashCode(email, code.trim()), 'hex')
  const stored = Buffer.from(otp.codeHash, 'hex')
  if (expected.length !== stored.length || !crypto.timingSafeEqual(expected, stored)) {
    throw invalidCode()
  }
}

/** Creates and mails a fresh 6-digit OTP; invalidates any prior live code. */
export async function sendCode(
  deps: ResolvedAuthDeps,
  email: string,
  purpose: OtpPurpose,
  pendingData?: OtpPendingData,
): Promise<void> {
  const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, '0')
  await deps.tokenRepo.createOtp({
    email,
    purpose,
    codeHash: hashCode(email, code),
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    pendingData,
  })

  const isEmailChange = purpose === 'email_change'
  const subject = isEmailChange
    ? 'Konfirmasi email baru CRM Wika Beton'
    : 'Kode masuk CRM Wika Beton'
  const heading = subject
  const intro = isEmailChange
    ? 'Gunakan kode verifikasi 6 digit berikut untuk mengonfirmasi perubahan email akun CRM Wika Beton Anda:'
    : 'Gunakan kode verifikasi 6 digit berikut untuk masuk ke CRM Wika Beton:'
  const text = `${subject} Anda adalah: ${code}\n\nKode ini berlaku selama 10 menit. Jika Anda tidak meminta kode ini, abaikan email ini.`
  const html = renderMailLayout({
    heading,
    bodyHtml: `<p>${escapeHtml(intro)}</p>
    <div style="margin: 24px 0; text-align: center;">
      <span style="display: inline-block; font-size: 32px; font-weight: 700; letter-spacing: 6px; color: #0077B6; background: #eff6ff; padding: 12px 24px; border-radius: 8px; font-family: monospace;">${escapeHtml(code)}</span>
    </div>`,
    footerText:
      'Kode ini berlaku selama 10 menit. Jika Anda tidak meminta kode ini, abaikan email ini.',
  })

  void (async () => {
    const sender = deps.emailSender ?? (await deps.systemMailUsecase.getSender())
    await sender.send({ to: email, subject, text, html })
  })().catch((err: unknown) => {
    logger.warn(`Failed to send ${purpose} OTP email`, err)
  })
}

export const sendLoginCode = (deps: ResolvedAuthDeps, email: string) =>
  sendCode(deps, email, 'login')
