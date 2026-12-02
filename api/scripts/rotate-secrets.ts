// Re-encrypts every stored secret with the active ENCRYPTION_KEYS entry (the first one).
// Usage: bun run secrets:rotate [--dry-run] [--batch-size=100]
// Rotation flow: prepend a new key to ENCRYPTION_KEYS, deploy, run this, then drop old keys.
import { createSecretCipher } from '../src/common/encryption'
import { rotateSecrets, type SecretColumn } from '../src/common/secret-rotation'
import { env } from '../src/config/env'
import { client } from '../src/db/seed/client'

// Every encrypted column belongs here. New secret column = one more entry.
const columns: SecretColumn[] = []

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
  const summaries = await rotateSecrets({ cipher, columns, batchSize, dryRun })
  if (summaries.length === 0) {
    console.log('No encrypted columns registered.')
  }
  for (const s of summaries) {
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
