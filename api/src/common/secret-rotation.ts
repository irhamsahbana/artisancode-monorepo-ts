import type { SecretCipher } from './encryption'

/** One encrypted column. Add an entry to `scripts/rotate-secrets.ts` to cover a new secret column. */
export interface SecretColumn {
  name: string
  /** AAD the value was encrypted with; must match what the writer passes to encryptSecret. */
  context(id: string): string
  /** Next rows after `afterId` (keyset paging, ordered by id). */
  list(afterId: string | null, limit: number): Promise<{ id: string; value: string }[]>
  /** Replace `oldValue` with `newValue` only if the row still holds `oldValue`; false = it changed meanwhile. */
  save(id: string, oldValue: string, newValue: string): Promise<boolean>
}

export interface RotationSummary {
  column: string
  scanned: number
  rotated: number
  skipped: number
  failed: { id: string; reason: string }[]
}

/**
 * Re-encrypts every value that is not on the active key version. Idempotent: values already on
 * the active version are skipped, so a second run rotates nothing. With `dryRun` nothing is written.
 */
export async function rotateSecrets(opts: {
  cipher: SecretCipher
  columns: SecretColumn[]
  batchSize?: number
  dryRun?: boolean
}): Promise<RotationSummary[]> {
  const { cipher, columns, batchSize = 100, dryRun = false } = opts
  const summaries: RotationSummary[] = []

  for (const column of columns) {
    const summary: RotationSummary = {
      column: column.name,
      scanned: 0,
      rotated: 0,
      skipped: 0,
      failed: [],
    }
    let afterId: string | null = null

    for (;;) {
      const rows = await column.list(afterId, batchSize)
      if (rows.length === 0) break
      afterId = rows[rows.length - 1].id

      for (const { id, value } of rows) {
        summary.scanned++
        try {
          if (cipher.versionOf(value) === cipher.activeVersion) {
            summary.skipped++
            continue
          }
          const next = cipher.encrypt(cipher.decrypt(value, column.context(id)), column.context(id))
          if (dryRun || (await column.save(id, value, next))) summary.rotated++
          else summary.skipped++ // changed by someone else since we read it; the next run sees it
        } catch (error) {
          // Never put the value in the report; the id and reason are enough to investigate
          summary.failed.push({
            id,
            reason: error instanceof Error ? error.message : String(error),
          })
        }
      }
    }
    summaries.push(summary)
  }
  return summaries
}
