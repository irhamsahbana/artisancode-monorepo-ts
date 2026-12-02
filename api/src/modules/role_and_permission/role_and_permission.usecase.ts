import { withSpan } from '@artisancode/observability'

import {
  IRoleAndPermissionRepo,
  IRoleAndPermissionUsecase,
} from '@/contracts/role_and_permission.contract'

import { createRole } from './role_and_permission.usecase/create-role'
import { deleteRole } from './role_and_permission.usecase/delete-role'
import { findRoleById } from './role_and_permission.usecase/find-by-id'
import { findPermissionList } from './role_and_permission.usecase/find-permission-list'
import { findRoleList } from './role_and_permission.usecase/find-role-list'
import { getPermissionNamesByRoleId } from './role_and_permission.usecase/get-permission-names-by-role-id'
import { updateRole } from './role_and_permission.usecase/update-role'

export interface RoleAndPermissionUsecaseDeps {
  repo: IRoleAndPermissionRepo
}

export function createRoleAndPermissionUsecase(
  repo: IRoleAndPermissionRepo,
): IRoleAndPermissionUsecase {
  const deps: RoleAndPermissionUsecaseDeps = { repo }

  return {
    createRole: (req) =>
      withSpan('RoleAndPermissionUsecase.createRole', () => createRole(deps, req)),
    findRoleList: (req) =>
      withSpan('RoleAndPermissionUsecase.findRoleList', () => findRoleList(deps, req)),
    findRoleById: (id) =>
      withSpan('RoleAndPermissionUsecase.findRoleById', () => findRoleById(deps, id)),
    updateRole: (req) =>
      withSpan('RoleAndPermissionUsecase.updateRole', () => updateRole(deps, req)),
    deleteRole: (id) =>
      withSpan('RoleAndPermissionUsecase.deleteRole', () => deleteRole(deps, id)),
    findPermissionList: (req) =>
      withSpan('RoleAndPermissionUsecase.findPermissionList', () =>
        findPermissionList(deps, req),
      ),
    getPermissionNamesByRoleId: (roleId) =>
      withSpan('RoleAndPermissionUsecase.getPermissionNamesByRoleId', () =>
        getPermissionNamesByRoleId(deps, roleId),
      ),
  }
}

export default createRoleAndPermissionUsecase
