import { env } from '@/config/env'

import { createSecretCipher } from './secret-cipher'

export { comparePassword, hashPassword } from './password'
export {
  type ContactEncryptedColumn,
  contactFieldContext,
  createSecretCipher,
  type CustomerEncryptedColumn,
  customerFieldContext,
  type SecretCipher,
  systemMailPasswordContext,
} from './secret-cipher'

const cipher = createSecretCipher(env.ENCRYPTION_KEYS)

/** Encrypt a secret for storage. `context` names the row and column, e.g. `table:<id>:column`. */
export const encryptSecret = cipher.encrypt

/** Decrypt a value from `encryptSecret`; throws when the key version or `context` does not match. */
export const decryptSecret = cipher.decrypt

export const secretKeyVersion = cipher.versionOf

/** Encrypts non-empty strings; null, undefined, and empty strings stay null. */
export function encryptOptional(value: string | null | undefined, context: string): string | null {
  if (!value) return null
  return encryptSecret(value, context)
}

/** Decrypts non-empty ciphertexts; null, undefined, and empty strings stay null. */
export function decryptOptional(value: string | null | undefined, context: string): string | null {
  if (!value) return null
  return decryptSecret(value, context)
}
