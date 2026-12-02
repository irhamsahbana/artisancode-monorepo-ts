import { type EncryptionKey, parseEncryptionKeys } from './encryption-keys'

export interface ScriptEnv {
  DATABASE_URL: string
  ENCRYPTION_KEYS: EncryptionKey[]
}

/**
 * Lightweight env loader for standalone CLI scripts (seed, rotate-secrets, credentials).
 * Does not require `--mode` or server/worker-only vars.
 */
export function loadScriptEnv(
  opts: { requireEncryptionKeys?: boolean } = {},
  sourceEnv: Record<string, string | undefined> = process.env,
): ScriptEnv {
  const databaseUrl = sourceEnv.DATABASE_URL?.trim()
  if (!databaseUrl) {
    throw new Error('DATABASE_URL env var is not set')
  }

  const rawKeys = sourceEnv.ENCRYPTION_KEYS?.trim() ?? ''
  let encryptionKeys: EncryptionKey[] = []
  if (opts.requireEncryptionKeys || rawKeys) {
    encryptionKeys = parseEncryptionKeys(rawKeys)
  }

  return {
    DATABASE_URL: databaseUrl,
    ENCRYPTION_KEYS: encryptionKeys,
  }
}
