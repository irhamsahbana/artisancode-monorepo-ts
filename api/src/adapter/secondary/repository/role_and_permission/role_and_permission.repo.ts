import { withSpan } from '@artisancode/observability'

import { IRoleAndPermissionRepo } from '@/contracts/role_and_permission.contract'
import { permissions, roles } from '@/db/schema'
import * as Entity from '@/entities/role.entity'

import { createRole } from './role_and_permission.repo/create-role'
import { deleteRole } from './role_and_permission.repo/delete-role'
import { findRoleById } from './role_and_permission.repo/find-by-id'
import { findPermissionList } from './role_and_permission.repo/find-permission-list'
import { findPermissionNamesByRoleId } from './role_and_permission.repo/find-permission-names-by-role-id'
import { findRoleList } from './role_and_permission.repo/find-role-list'
import { updateRole } from './role_and_permission.repo/update-role'

export interface RoleAndPermissionRepoDeps {
  toRoleEntity: (
    data: typeof roles.$inferSelect & {
      rolePermissions?: { permission: typeof permissions.$inferSelect }[]
    },
  ) => Entity.Role
  toPermissionEntity: (data: typeof permissions.$inferSelect) => Entity.Permission
}

function toRoleEntity(
  data: typeof roles.$inferSelect & {
    rolePermissions?: { permission: typeof permissions.$inferSelect }[]
  },
): Entity.Role {
  const permissionsList = data.rolePermissions?.map((rp) => rp.permission.name)
  return {
    id: data.id,
    name: data.name,
    description: data.description,
    isSystem: data.isSystem,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    deletedAt: data.deletedAt,
    permissions: permissionsList,
  }
}

function toPermissionEntity(data: typeof permissions.$inferSelect): Entity.Permission {
  return {
    id: data.id,
    name: data.name,
    description: data.description,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    deletedAt: data.deletedAt,
  }
}

export function createRoleAndPermissionRepo(): IRoleAndPermissionRepo {
  const deps: RoleAndPermissionRepoDeps = { toRoleEntity, toPermissionEntity }

  return {
    createRole: (req) =>
      withSpan('RoleAndPermissionRepo.createRole', () => createRole(deps, req)),
    findRoleList: (req) =>
      withSpan('RoleAndPermissionRepo.findRoleList', () => findRoleList(deps, req)),
    findRoleById: (id) =>
      withSpan('RoleAndPermissionRepo.findRoleById', () => findRoleById(deps, id)),
    updateRole: (req) =>
      withSpan('RoleAndPermissionRepo.updateRole', () => updateRole(deps, req)),
    deleteRole: (id) => withSpan('RoleAndPermissionRepo.deleteRole', () => deleteRole(id)),
    findPermissionList: (req) =>
      withSpan('RoleAndPermissionRepo.findPermissionList', () => findPermissionList(deps, req)),
    findPermissionNamesByRoleId: (roleId) =>
      withSpan('RoleAndPermissionRepo.findPermissionNamesByRoleId', () =>
        findPermissionNamesByRoleId(roleId),
      ),
  }
}

export default createRoleAndPermissionRepo
