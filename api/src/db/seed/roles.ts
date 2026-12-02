import { upsertAdminRoleWithExecutor } from '../upsert-admin-role'
import { db } from './client'

export async function upsertRole(permissionIds: string[]) {
  const { role, created, linkedCount, existingLinkCount } = await upsertAdminRoleWithExecutor(
    permissionIds,
    db,
  )
  if (created) {
    console.log(`  role created: ${role.id}`)
  } else {
    console.log(`  role exists: ${role.id}`)
  }
  console.log(`  role_permissions: ${linkedCount} linked (${existingLinkCount} already existed)`)
  return role
}
