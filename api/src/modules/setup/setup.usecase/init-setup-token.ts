import crypto from 'crypto'

import { env } from '@/config/env'
import logger from '@/config/logger'

import { resolveSetupDeps, SetupUsecaseDeps } from './helpers'

export async function initSetupTokenIfNeeded(deps: SetupUsecaseDeps): Promise<string | null> {
  const d = resolveSetupDeps(deps)
  const userCount = await d.repo.countUsers()
  if (userCount > 0) {
    d.tokenStore.clearToken()
    return null
  }

  // URL-safe token >= 24 chars (32 random bytes as base64url is 43 characters)
  const token = crypto.randomBytes(32).toString('base64url')
  d.tokenStore.setToken(token)

  // Shown once on stdout, the one place only the operator reads.
  // Not through the logger on purpose: redaction would mask it and OTEL/Loki would ship it.
  console.log(
    `\n================================================================================\n` +
      `  Initial setup required.\n` +
      `  Open ${env.WEB_URL}/setup and enter this one-time setup code:\n` +
      `  ${token}\n` +
      `================================================================================\n`,
  )
  logger.info('Initial setup required: the one-time setup code is printed on stdout')

  return token
}
