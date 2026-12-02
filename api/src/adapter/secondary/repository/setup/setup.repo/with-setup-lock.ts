import { sql } from 'drizzle-orm'

import { getExecutor, transactor } from '@/common/executor'

export async function withSetupLock<T>(fn: () => Promise<T>): Promise<T> {
  return await transactor.withinTransaction(async () => {
    // Advisory transaction lock using a 64-bit integer key for setup
    await getExecutor().execute(sql`SELECT pg_advisory_xact_lock(738871)`)
    return await fn()
  })
}
