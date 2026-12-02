import { PERMISSION_ACTIONS, PERMISSION_MODULES, PERMISSIONS } from '@artisancode/api-types'
import { eq } from 'drizzle-orm'

import type { Executor } from '@/common/executor'
import * as schema from '@/db/schema'

const { permissions, roles, rolePermissions } = schema

// Permission label lookup: "customers.view" → "Pelanggan: Lihat"
const MODULE_LABELS = new Map<string, string>(PERMISSION_MODULES.map((m) => [m.key, m.label]))
const ACTION_LABELS = new Map<string, string>(PERMISSION_ACTIONS.map((a) => [a.key, a.label]))

export async function upsertPermissionsWithExecutor(executor: Executor): Promise<string[]> {
  const ids: string[] = []

  for (const name of PERMISSIONS) {
    const existing = await executor.query.permissions.findFirst({
      where: (t, { eq: eqOp, and, isNull }) => and(eqOp(t.name, name), isNull(t.deletedAt)),
    })
    if (existing) {
      ids.push(existing.id)
      continue
    }
    const [moduleKey, actionKey] = name.split('.')
    const [row] = await executor
      .insert(permissions)
      .values({
        name,
        description: `${MODULE_LABELS.get(moduleKey) ?? moduleKey}: ${ACTION_LABELS.get(actionKey) ?? actionKey}`,
      })
      .returning()
    ids.push(row.id)
  }

  return ids
}

export async function upsertAdminRoleWithExecutor(
  permissionIds: string[],
  executor: Executor,
): Promise<{
  role: typeof roles.$inferSelect
  created: boolean
  linkedCount: number
  existingLinkCount: number
}> {
  const existing = await executor.query.roles.findFirst({
    where: (t, { eq: eqOp, and, isNull }) => and(eqOp(t.name, 'Admin'), isNull(t.deletedAt)),
  })
  const role =
    existing ??
    (
      await executor
        .insert(roles)
        .values({ name: 'Admin', description: 'Full access administrator', isSystem: true })
        .returning()
    )[0]

  if (existing && !existing.isSystem) {
    await executor.update(roles).set({ isSystem: true }).where(eq(roles.id, existing.id))
  }

  // Link all permissions to Admin (skip already-linked rows so re-runs are safe)
  const linked = await executor
    .select({ permissionId: rolePermissions.permissionId })
    .from(rolePermissions)
    .where(eq(rolePermissions.roleId, role.id))
  const linkedIds = new Set(linked.map((rp) => rp.permissionId))
  const toInsert = permissionIds.filter((id) => !linkedIds.has(id))
  if (toInsert.length > 0) {
    await executor
      .insert(rolePermissions)
      .values(toInsert.map((permissionId) => ({ roleId: role.id, permissionId })))
  }

  return {
    role,
    created: !existing,
    linkedCount: toInsert.length,
    existingLinkCount: linkedIds.size,
  }
}
