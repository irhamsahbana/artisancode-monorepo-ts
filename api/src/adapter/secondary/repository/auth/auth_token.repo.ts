import { withSpan } from '@artisancode/observability'

import type { IAuthTokenRepo } from '@/contracts/auth.contract'

import { claimOtpAttempt } from './auth_token.repo/claim-otp-attempt'
import { consumeOtp } from './auth_token.repo/consume-otp'
import { createOtp } from './auth_token.repo/create-otp'
import { findActiveOtp } from './auth_token.repo/find-active-otp'
import { findRecentOtp } from './auth_token.repo/find-recent-otp'
import { invalidateOtps } from './auth_token.repo/invalidate-otps'

export function createAuthTokenRepo(): IAuthTokenRepo {
  return {
    createOtp: (data) => withSpan('AuthTokenRepo.createOtp', () => createOtp(data)),
    findRecentOtp: (email, purpose) =>
      withSpan('AuthTokenRepo.findRecentOtp', () => findRecentOtp(email, purpose)),
    findActiveOtp: (email, purpose) =>
      withSpan('AuthTokenRepo.findActiveOtp', () => findActiveOtp(email, purpose)),
    claimOtpAttempt: (id) => withSpan('AuthTokenRepo.claimOtpAttempt', () => claimOtpAttempt(id)),
    consumeOtp: (id) => withSpan('AuthTokenRepo.consumeOtp', () => consumeOtp(id)),
    invalidateOtps: (email, purpose) =>
      withSpan('AuthTokenRepo.invalidateOtps', () => invalidateOtps(email, purpose)),
  }
}

export default createAuthTokenRepo
