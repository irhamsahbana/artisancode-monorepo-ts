import crypto from 'node:crypto'

import bcrypt from 'bcrypt'

import type { EncryptionKey } from '@/config/encryption-keys'
import { env } from '@/config/env'

export const hashPassword = async (password: string): Promise<string> => {
  const salt = await bcrypt.genSalt(10)
  return bcrypt.hash(password, salt)
}

export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(password, hash)
}

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12

export interface SecretCipher {
  /** Version new ciphertexts are written with (the first configured key). */
  activeVersion: string
  encrypt(plainText: string, context: string): string
  decrypt(cipherText: string, context: string): string
  /** Key version a stored ciphertext was written with, without decrypting it. */
  versionOf(cipherText: string): string
}

/**
 * AES-256-GCM with versioned keys. Format: `<version>:<iv>:<tag>:<data>` (base64url).
 * `context` (e.g. `table:<id>:column`) is the GCM AAD: a ciphertext only decrypts
 * with the context it was encrypted with, so it cannot be copied to another row or column.
 * The first key encrypts; every key decrypts, which is what makes rotation possible.
 */
export function createSecretCipher(keys: EncryptionKey[]): SecretCipher {
  const byVersion = new Map(keys.map((k) => [k.version, k.key]))
  const active = keys[0]

  const requireKeys = (): EncryptionKey => {
    if (!active) {
      throw new Error('ENCRYPTION_KEYS is not configured; cannot encrypt or decrypt secrets')
    }
    return active
  }

  const split = (cipherText: string) => {
    const parts = cipherText.split(':')
    if (parts.length !== 4) throw new Error('Invalid ciphertext format')
    return parts as [string, string, string, string]
  }

  return {
    get activeVersion() {
      return requireKeys().version
    },
    versionOf: (cipherText) => split(cipherText)[0],
    encrypt(plainText, context) {
      const key = requireKeys()
      const iv = crypto.randomBytes(IV_LENGTH)
      const cipher = crypto.createCipheriv(ALGORITHM, key.key, iv)
      cipher.setAAD(Buffer.from(context))
      const data = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()])
      const tag = cipher.getAuthTag()
      return [key.version, ...[iv, tag, data].map((b) => b.toString('base64url'))].join(':')
    },
    decrypt(cipherText, context) {
      requireKeys()
      const [version, iv, tag, data] = split(cipherText)
      const key = byVersion.get(version)
      if (!key) throw new Error(`Unknown encryption key version "${version}"`)
      const decipher = crypto.createDecipheriv(ALGORITHM, key, Buffer.from(iv, 'base64url'))
      decipher.setAAD(Buffer.from(context))
      decipher.setAuthTag(Buffer.from(tag, 'base64url'))
      const plain = Buffer.concat([
        decipher.update(Buffer.from(data, 'base64url')),
        decipher.final(),
      ])
      return plain.toString('utf8')
    },
  }
}

const cipher = createSecretCipher(env.ENCRYPTION_KEYS)

/** Encrypt a secret for storage. `context` names the row and column, e.g. `table:<id>:column`. */
export const encryptSecret = cipher.encrypt

/** Decrypt a value from `encryptSecret`; throws when the key version or `context` does not match. */
export const decryptSecret = cipher.decrypt

export const secretKeyVersion = cipher.versionOf

/** AAD context for system SMTP password. Bound to the row id so it cannot be moved between rows. */
export const systemMailPasswordContext = (id: string) => `system_mail_settings:${id}:password`

export type ContactEncryptedColumn =
  | 'date_of_birth'
  | 'birth_place'
  | 'address'
  | 'religion'
  | 'spouse_name'
  | 'spouse_occupation'
  | 'children_names'
  | 'children_occupation'
  | 'profiling'
  | 'notes'

export type CustomerEncryptedColumn = 'npwp' | 'skt' | 'notes'

/** AAD context for encrypted `contacts` columns, bound to row id + column name. */
export const contactFieldContext = (id: string, column: ContactEncryptedColumn) =>
  `contacts:${id}:${column}`

/** AAD context for encrypted `customers` columns, bound to row id + column name. */
export const customerFieldContext = (id: string, column: CustomerEncryptedColumn) =>
  `customers:${id}:${column}`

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
