// Re-encrypts every stored secret with the active ENCRYPTION_KEYS entry (the first one).
// Usage: bun run secrets:rotate [--dry-run] [--batch-size=100]
// Rotation flow: prepend a new key to ENCRYPTION_KEYS, deploy, run this, then drop old keys.
import { and, asc, eq, gt, isNotNull } from 'drizzle-orm'


import {
  contactFieldContext,
  createSecretCipher,
  customerFieldContext,
  systemMailPasswordContext,
} from '../src/common/secret-cipher'
import { rotateSecrets, type SecretColumn } from '../src/common/secret-rotation'
import { loadScriptEnv } from '../src/config/script-env'
import { contacts, customers, systemMailSettings } from '../src/db/schema'

import type { db as seedDb } from '../src/db/seed/client'
import type { AnyPgColumn, PgTable } from 'drizzle-orm/pg-core'

type DbClient = typeof seedDb

function columnEntry(
  dbClient: DbClient,
  name: string,
  table: PgTable,
  idCol: AnyPgColumn,
  prop: string,
  col: AnyPgColumn,
  context: (id: string) => string,
): SecretColumn {
  return {
    name,
    context,
    list: async (afterId, limit) => {
      const rows = await dbClient
        .select({ id: idCol, value: col })
        .from(table)
        .where(afterId ? and(isNotNull(col), gt(idCol, afterId)) : isNotNull(col))
        .orderBy(asc(idCol))
        .limit(limit)
      return rows as { id: string; value: string }[]
    },
    save: async (id, oldValue, newValue) => {
      const updated = await dbClient
        .update(table)
        .set({ [prop]: newValue } as Record<string, unknown>)
        .where(and(eq(idCol, id), eq(col, oldValue)))
        .returning({ id: idCol })
      return updated.length > 0
    },
  }
}

// Every encrypted column belongs here. New secret column = one more entry.
export function buildSecretColumns(dbClient: DbClient): SecretColumn[] {
  return [
    columnEntry(
      dbClient,
      'system_mail_settings.encrypted_password',
      systemMailSettings,
      systemMailSettings.id,
      'encryptedPassword',
      systemMailSettings.encryptedPassword,
      systemMailPasswordContext,
    ),
    columnEntry(
      dbClient,
      'contacts.date_of_birth',
      contacts,
      contacts.id,
      'dateOfBirth',
      contacts.dateOfBirth,
      (id) => contactFieldContext(id, 'date_of_birth'),
    ),
    columnEntry(
      dbClient,
      'contacts.birth_place',
      contacts,
      contacts.id,
      'birthPlace',
      contacts.birthPlace,
      (id) => contactFieldContext(id, 'birth_place'),
    ),
    columnEntry(
      dbClient,
      'contacts.address',
      contacts,
      contacts.id,
      'address',
      contacts.address,
      (id) => contactFieldContext(id, 'address'),
    ),
    columnEntry(
      dbClient,
      'contacts.religion',
      contacts,
      contacts.id,
      'religion',
      contacts.religion,
      (id) => contactFieldContext(id, 'religion'),
    ),
    columnEntry(
      dbClient,
      'contacts.spouse_name',
      contacts,
      contacts.id,
      'spouseName',
      contacts.spouseName,
      (id) => contactFieldContext(id, 'spouse_name'),
    ),
    columnEntry(
      dbClient,
      'contacts.spouse_occupation',
      contacts,
      contacts.id,
      'spouseOccupation',
      contacts.spouseOccupation,
      (id) => contactFieldContext(id, 'spouse_occupation'),
    ),
    columnEntry(
      dbClient,
      'contacts.children_names',
      contacts,
      contacts.id,
      'childrenNames',
      contacts.childrenNames,
      (id) => contactFieldContext(id, 'children_names'),
    ),
    columnEntry(
      dbClient,
      'contacts.children_occupation',
      contacts,
      contacts.id,
      'childrenOccupation',
      contacts.childrenOccupation,
      (id) => contactFieldContext(id, 'children_occupation'),
    ),
    columnEntry(
      dbClient,
      'contacts.profiling',
      contacts,
      contacts.id,
      'profiling',
      contacts.profiling,
      (id) => contactFieldContext(id, 'profiling'),
    ),
    columnEntry(
      dbClient,
      'contacts.notes',
      contacts,
      contacts.id,
      'notes',
      contacts.notes,
      (id) => contactFieldContext(id, 'notes'),
    ),
    columnEntry(
      dbClient,
      'customers.npwp',
      customers,
      customers.id,
      'npwp',
      customers.npwp,
      (id) => customerFieldContext(id, 'npwp'),
    ),
    columnEntry(
      dbClient,
      'customers.skt',
      customers,
      customers.id,
      'skt',
      customers.skt,
      (id) => customerFieldContext(id, 'skt'),
    ),
    columnEntry(
      dbClient,
      'customers.notes',
      customers,
      customers.id,
      'notes',
      customers.notes,
      (id) => customerFieldContext(id, 'notes'),
    ),
  ]
}

if (import.meta.main) {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    console.log('Usage: bun run secrets:rotate [--dry-run] [--batch-size=100]')
    process.exit(0)
  }

  const dryRun = process.argv.includes('--dry-run')
  const batchArg = process.argv.find((a) => a.startsWith('--batch-size='))
  const batchSize = batchArg ? Number(batchArg.split('=')[1]) : 100
  if (!Number.isInteger(batchSize) || batchSize < 1) {
    console.error('--batch-size must be a positive integer')
    process.exit(1)
  }

  const { ENCRYPTION_KEYS } = loadScriptEnv({ requireEncryptionKeys: true })
  const { client, db } = await import('../src/db/seed/client')
  const cipher = createSecretCipher(ENCRYPTION_KEYS)
  console.log(
    `Active key version: ${cipher.activeVersion}${dryRun ? ' (dry run, nothing is written)' : ''}`,
  )

  let failures = 0
  try {
    const columns = buildSecretColumns(db)
    for (const s of await rotateSecrets({ cipher, columns, batchSize, dryRun })) {
      console.log(
        `${s.column}: scanned ${s.scanned}, ${dryRun ? 'would rotate' : 'rotated'} ${s.rotated}, already current/skipped ${s.skipped}, failed ${s.failed.length}`,
      )
      for (const f of s.failed) console.error(`  ${s.column} id=${f.id}: ${f.reason}`)
      failures += s.failed.length
    }
  } finally {
    await client.end()
  }
  process.exit(failures > 0 ? 1 : 0)
}
