import { upsertPermissionsWithExecutor } from '../upsert-admin-role'
import { db } from './client'

export async function upsertPermissions() {
  const ids = await upsertPermissionsWithExecutor(db)
  console.log(`  permissions: ${ids.length} records`)
  return ids
}
