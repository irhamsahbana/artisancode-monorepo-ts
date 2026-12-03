import type { OtpPendingData, OtpPurpose } from '@/db/schema/tables/email_otp'
import type { LoginRes } from '@/entities/user.entity'

export interface EmailOtpRecord {
  id: string
  email: string
  purpose: OtpPurpose
  codeHash: string
  attempts: number
  pendingData: OtpPendingData | null
  expiresAt: Date
  consumedAt: Date | null
  createdAt: Date
}

export interface IAuthTokenRepo {
  createOtp(data: {
    email: string
    purpose: OtpPurpose
    codeHash: string
    expiresAt: Date
    pendingData?: OtpPendingData | null
  }): Promise<void>
  findRecentOtp(email: string, purpose: OtpPurpose): Promise<{ createdAt: Date } | null>
  findActiveOtp(email: string, purpose: OtpPurpose): Promise<EmailOtpRecord | null>
  claimOtpAttempt(id: string): Promise<boolean>
  consumeOtp(id: string): Promise<boolean>
  invalidateOtps(email: string, purpose: OtpPurpose): Promise<void>
}

export interface RequestLoginCodeReq {
  email: string
}

export interface RequestLoginCodeRes {
  sent: boolean
  retryAfterSeconds: number
}

export interface VerifyCodeReq {
  email: string
  code: string
}

export interface RequestEmailChangeReq {
  newEmail: string
}

export interface VerifyEmailChangeReq {
  newEmail: string
  code: string
}

export interface IAuthUsecase {
  requestLoginCode(req: RequestLoginCodeReq): Promise<RequestLoginCodeRes>
  verifyLoginCode(req: VerifyCodeReq): Promise<LoginRes>
  requestEmailChange(userId: string, req: RequestEmailChangeReq): Promise<RequestLoginCodeRes>
  verifyEmailChange(userId: string, req: VerifyEmailChangeReq): Promise<LoginRes>
}
