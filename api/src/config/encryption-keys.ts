export interface EncryptionKey {
  version: string
  key: Buffer
}

const VERSION = /^[A-Za-z0-9_-]+$/

/**
 * Parses ENCRYPTION_KEYS: comma-separated `<version>:<base64 32-byte key>`.
 * The first entry is the active (encrypting) key; all entries can decrypt.
 * Throws a message that names the offending entry (never the key material).
 */
export function parseEncryptionKeys(raw: string | undefined): EncryptionKey[] {
  const entries = (raw ?? '')
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean)
  if (entries.length === 0) {
    throw new Error(
      'ENCRYPTION_KEYS is required: "<version>:<base64 32-byte key>[,...]" (generate: openssl rand -base64 32)',
    )
  }

  const seen = new Set<string>()
  return entries.map((entry, i) => {
    const sep = entry.indexOf(':')
    const version = sep < 0 ? '' : entry.slice(0, sep)
    if (!VERSION.test(version)) {
      throw new Error(
        `ENCRYPTION_KEYS entry #${i + 1} must look like "<version>:<base64 key>" (version: letters, digits, _ or -)`,
      )
    }
    if (seen.has(version)) throw new Error(`ENCRYPTION_KEYS has duplicate version "${version}"`)
    seen.add(version)

    const b64 = entry.slice(sep + 1)
    const key = Buffer.from(b64, 'base64')
    // Buffer.from is lenient; re-encoding catches stray characters and wrong padding
    if (key.length !== 32 || key.toString('base64') !== b64) {
      throw new Error(
        `ENCRYPTION_KEYS version "${version}" must be base64 of exactly 32 bytes (openssl rand -base64 32)`,
      )
    }
    return { version, key }
  })
}
