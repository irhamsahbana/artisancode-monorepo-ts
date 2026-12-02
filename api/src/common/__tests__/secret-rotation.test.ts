import { describe, expect, it } from 'bun:test'

import { buildSecretColumns } from '../../../scripts/rotate-secrets'
import { contactFieldContext, createSecretCipher, customerFieldContext } from '../encryption'
import { rotateSecrets, type SecretColumn } from '../secret-rotation'

const v1 = { version: 'v1', key: Buffer.alloc(32, 1) }
const v2 = { version: 'v2', key: Buffer.alloc(32, 2) }
const ctx = (id: string) => `thing:${id}:secret`

/** In-memory column: id -> ciphertext, paged by id like the real one. */
function fakeColumn(rows: Map<string, string>): SecretColumn & { saves: number } {
  const column = {
    name: 'things.secret',
    context: ctx,
    saves: 0,
    async list(afterId: string | null, limit: number) {
      return [...rows.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .filter(([id]) => afterId === null || id > afterId)
        .slice(0, limit)
        .map(([id, value]) => ({ id, value }))
    },
    async save(id: string, oldValue: string, newValue: string) {
      if (rows.get(id) !== oldValue) return false
      rows.set(id, newValue)
      column.saves++
      return true
    },
  }
  return column
}

describe('rotateSecrets', () => {
  const oldCipher = createSecretCipher([v1])
  const cipher = createSecretCipher([v2, v1])

  function seed() {
    const rows = new Map<string, string>()
    for (const id of ['a', 'b', 'c', 'd', 'e']) rows.set(id, oldCipher.encrypt(`pw-${id}`, ctx(id)))
    rows.set('f', cipher.encrypt('pw-f', ctx('f'))) // already on the active key
    return rows
  }

  it('re-encrypts only values not on the active version, in batches', async () => {
    const rows = seed()
    const before = rows.get('f')
    const column = fakeColumn(rows)

    const [summary] = await rotateSecrets({ cipher, columns: [column], batchSize: 2 })

    expect(summary).toMatchObject({ scanned: 6, rotated: 5, skipped: 1, failed: [] })
    expect(rows.get('f')).toBe(before)
    for (const [id, value] of rows) {
      expect(cipher.versionOf(value)).toBe('v2')
      expect(cipher.decrypt(value, ctx(id))).toBe(`pw-${id}`)
    }
  })

  it('is idempotent: a second run rotates nothing', async () => {
    const column = fakeColumn(seed())
    await rotateSecrets({ cipher, columns: [column] })
    const savesAfterFirst = column.saves

    const [second] = await rotateSecrets({ cipher, columns: [column] })
    expect(second).toMatchObject({ scanned: 6, rotated: 0, skipped: 6 })
    expect(column.saves).toBe(savesAfterFirst)
  })

  it('dry run reports but writes nothing', async () => {
    const rows = seed()
    const snapshot = new Map(rows)
    const [summary] = await rotateSecrets({ cipher, columns: [fakeColumn(rows)], dryRun: true })
    expect(summary.rotated).toBe(5)
    expect(rows).toEqual(snapshot)
  })

  it('reports undecryptable rows without leaking values and keeps going', async () => {
    const rows = seed()
    rows.set('b', oldCipher.encrypt('pw-b', ctx('someone-else'))) // wrong AAD
    const [summary] = await rotateSecrets({ cipher, columns: [fakeColumn(rows)] })
    expect(summary.rotated).toBe(4)
    expect(summary.failed).toHaveLength(1)
    expect(summary.failed[0].id).toBe('b')
    expect(JSON.stringify(summary)).not.toContain('pw-b')
  })

  it('does not overwrite a row that changed after it was read', async () => {
    const rows = seed()
    const column = fakeColumn(rows)
    const realSave = column.save
    column.save = async (id, oldValue, newValue) => {
      if (id === 'a') rows.set('a', oldCipher.encrypt('changed', ctx('a')))
      return realSave(id, oldValue, newValue)
    }
    const [summary] = await rotateSecrets({ cipher, columns: [column] })
    expect(summary.rotated).toBe(4)
    expect(oldCipher.decrypt(rows.get('a') as string, ctx('a'))).toBe('changed')
  })
})

describe('buildSecretColumns', () => {
  it('registers system_mail_settings plus all 10 contacts and 3 customers encrypted columns', () => {
    const columns = buildSecretColumns({} as Parameters<typeof buildSecretColumns>[0])
    const byName = new Map(columns.map((c) => [c.name, c]))

    expect(columns).toHaveLength(14)

    const contactCols = [
      'date_of_birth',
      'birth_place',
      'address',
      'religion',
      'spouse_name',
      'spouse_occupation',
      'children_names',
      'children_occupation',
      'profiling',
      'notes',
    ] as const
    for (const col of contactCols) {
      const entry = byName.get(`contacts.${col}`)
      expect(entry).toBeDefined()
      expect(entry?.context('row-1')).toBe(contactFieldContext('row-1', col))
    }

    const customerCols = ['npwp', 'skt', 'notes'] as const
    for (const col of customerCols) {
      const entry = byName.get(`customers.${col}`)
      expect(entry).toBeDefined()
      expect(entry?.context('row-2')).toBe(customerFieldContext('row-2', col))
    }
  })
})
