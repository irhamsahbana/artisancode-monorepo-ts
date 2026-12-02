import { describe, expect, it } from 'bun:test'

import { parseEncryptionKeys } from '@/config/encryption-keys'

import { createSecretCipher, decryptSecret, encryptSecret } from '../encryption'

const key = (n: number) => Buffer.alloc(32, n).toString('base64')
const ctx = 'thing:item-1:secret'

describe('encryptSecret / decryptSecret (AES-256-GCM, versioned, AAD-bound)', () => {
  it('round-trips and writes <version>:<iv>:<tag>:<data> in base64url', () => {
    const cipherText = encryptSecret('abcd efgh ijkl mnop', ctx)
    expect(cipherText).not.toContain('abcd')
    const parts = cipherText.split(':')
    expect(parts).toHaveLength(4)
    expect(parts[0]).toBe('test1')
    for (const part of parts.slice(1)) expect(part).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(decryptSecret(cipherText, ctx)).toBe('abcd efgh ijkl mnop')
  })

  it('uses a fresh IV every time', () => {
    expect(encryptSecret('x', ctx)).not.toBe(encryptSecret('x', ctx))
  })

  it('fails with a different context (ciphertext is bound to its row and column)', () => {
    const cipherText = encryptSecret('secret', 'thing:item-1:secret')
    expect(() => decryptSecret(cipherText, 'thing:item-2:secret')).toThrow()
    expect(() => decryptSecret(cipherText, 'thing:item-1:other')).toThrow()
  })

  it('fails on tampered iv, tag or data', () => {
    const [v, iv, tag, data] = encryptSecret('secret', ctx).split(':')
    const flip = (s: string) => (s[0] === 'A' ? 'B' : 'A') + s.slice(1)
    expect(() => decryptSecret([v, flip(iv), tag, data].join(':'), ctx)).toThrow()
    expect(() => decryptSecret([v, iv, flip(tag), data].join(':'), ctx)).toThrow()
    expect(() => decryptSecret([v, iv, tag, flip(data)].join(':'), ctx)).toThrow()
  })

  it('rejects malformed input and unknown key versions with a clear error', () => {
    expect(() => decryptSecret('a:b:c', ctx)).toThrow('Invalid ciphertext format')
    const [, ...rest] = encryptSecret('secret', ctx).split(':')
    expect(() => decryptSecret(['nope', ...rest].join(':'), ctx)).toThrow(
      'Unknown encryption key version "nope"',
    )
  })

  it('still decrypts old-version data after a new key becomes active', () => {
    const v1 = { version: 'v1', key: Buffer.alloc(32, 1) }
    const v2 = { version: 'v2', key: Buffer.alloc(32, 2) }
    const old = createSecretCipher([v1]).encrypt('secret', ctx)

    const rotated = createSecretCipher([v2, v1])
    expect(rotated.decrypt(old, ctx)).toBe('secret')
    expect(rotated.versionOf(old)).toBe('v1')
    expect(rotated.versionOf(rotated.encrypt('secret', ctx))).toBe('v2')

    expect(() => createSecretCipher([v2]).decrypt(old, ctx)).toThrow(
      'Unknown encryption key version "v1"',
    )
  })

  it('allows creating a cipher without keys and throws a clear error only when used', () => {
    const empty = createSecretCipher([])
    expect(() => empty.activeVersion).toThrow('ENCRYPTION_KEYS is not configured')
    expect(() => empty.encrypt('secret', ctx)).toThrow('ENCRYPTION_KEYS is not configured')
    expect(() => empty.decrypt('v1:a:b:c', ctx)).toThrow('ENCRYPTION_KEYS is not configured')
  })
})

describe('parseEncryptionKeys (startup validation)', () => {
  it('parses several keys, first one active', () => {
    const keys = parseEncryptionKeys(`v2:${key(2)}, v1:${key(1)}`)
    expect(keys.map((k) => k.version)).toEqual(['v2', 'v1'])
    expect(keys[0].key).toHaveLength(32)
  })

  it.each([
    ['missing', undefined, 'ENCRYPTION_KEYS is required'],
    ['blank', ' , ', 'ENCRYPTION_KEYS is required'],
    ['no version', key(1), 'must look like'],
    ['empty version', `:${key(1)}`, 'must look like'],
    ['wrong length', `v1:${Buffer.alloc(16).toString('base64')}`, 'exactly 32 bytes'],
    ['not base64', 'v1:%%%not-base64%%%', 'exactly 32 bytes'],
    ['duplicate versions', `v1:${key(1)},v1:${key(2)}`, 'duplicate version "v1"'],
  ])('rejects %s', (_name, raw, message) => {
    expect(() => parseEncryptionKeys(raw)).toThrow(message)
  })

  it('never puts key material in the error', () => {
    const material = Buffer.alloc(16, 7).toString('base64')
    expect(() => parseEncryptionKeys(`v1:${material}`)).toThrow(/exactly 32 bytes/)
    try {
      parseEncryptionKeys(`v1:${material}`)
    } catch (e) {
      expect((e as Error).message).not.toContain(material)
    }
  })
})
