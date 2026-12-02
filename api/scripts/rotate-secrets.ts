// Re-encrypts every stored secret with the active ENCRYPTION_KEYS entry (the first one).
// Usage: bun run secrets:rotate [--dry-run] [--batch-size=100]
// Rotation flow: prepend a new key to ENCRYPTION_KEYS, deploy, run this, then drop old keys.
import { and, asc, eq, gt } from 'drizzle-orm'

import { createSecretCipher, systemMailPasswordContext } from '../src/common/encryption'
import { rotateSecrets, type SecretColumn } from '../src/common/secret-rotation'
import { env } from '../src/config/env'
import { systemMailSettings } from '../src/db/schema'
import { client, db } from '../src/db/seed/client'

// Every encrypted column belongs here. New secret column = one more entry.
const columns: SecretColumn[] = [
  {
    name: 'system_mail_settings.encrypted_password',
    context: systemMailPasswordContext,
    list: (afterId, limit) =>
      db
        .select({ id: systemMailSettings.id, value: systemMailSettings.encryptedPassword })
        .from(systemMailSettings)
        .where(afterId ? gt(systemMailSettings.id, afterId) : undefined)
        .orderBy(asc(systemMailSettings.id))
        .limit(limit),
    save: async (id, oldValue, newValue) => {
      const updated = await db
        .update(systemMailSettings)
        .set({ encryptedPassword: newValue })
        .where(
          and(
            eq(systemMailSettings.id, id),
            eq(systemMailSettings.encryptedPassword, oldValue),
          ),
        )
        .returning({ id: systemMailSettings.id })
      return updated.length > 0
    },
  },
]

const dryRun = process.argv.includes('--dry-run')
const batchArg = process.argv.find((a) => a.startsWith('--batch-size='))
const batchSize = batchArg ? Number(batchArg.split('=')[1]) : 100
if (!Number.isInteger(batchSize) || batchSize < 1) {
  console.error('--batch-size must be a positive integer')
  process.exit(1)
}

const cipher = createSecretCipher(env.ENCRYPTION_KEYS)
console.log(
  `Active key version: ${cipher.activeVersion}${dryRun ? ' (dry run, nothing is written)' : ''}`,
)

let failures = 0
try {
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
