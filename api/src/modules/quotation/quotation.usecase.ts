import { withSpan } from '@artisancode/observability'
import { and, eq, isNull } from 'drizzle-orm'

import { getExecutor } from '@/common/executor'
import { IQuotationRepo, IQuotationUsecase } from '@/contracts/quotation.contract'
import { permissions, rolePermissions, roles, users } from '@/db/schema'
import * as Entity from '@/entities/quotation.entity'
import { createNotifier, type NotificationRecipient, type Notifier } from '@/modules/notification'

import { assignProject } from './quotation.usecase/assign-project'
import { createQuotation } from './quotation.usecase/create'
import { findQuotationById } from './quotation.usecase/find-by-id'
import { findQuotationList } from './quotation.usecase/find-list'
import { updateQuotationStatus } from './quotation.usecase/update-status'

export interface QuotationUsecaseDeps {
  repo: IQuotationRepo
  notifier?: Notifier
  listQuotationRecipients?: () => Promise<NotificationRecipient[]>
}

// Forward-only lock: new -> in_review -> responded. responded is terminal.
export const ALLOWED_TRANSITIONS: Record<Entity.QuotationStatus, Entity.QuotationStatus[]> = {
  new: ['in_review'],
  in_review: ['responded'],
  responded: [],
}

async function defaultListQuotationRecipients(): Promise<NotificationRecipient[]> {
  const exec = getExecutor()
  const rows = await exec
    .selectDistinct({
      email: users.email,
      phone: users.phone,
      name: users.name,
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .innerJoin(rolePermissions, eq(roles.id, rolePermissions.roleId))
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(
      and(
        isNull(users.deletedAt),
        eq(users.status, 'active'),
        isNull(roles.deletedAt),
        isNull(permissions.deletedAt),
        eq(permissions.name, 'quotations.update'),
      ),
    )

  if (rows.length > 0) return rows

  // Fallback to Admin role if no role has quotations.update
  return exec
    .select({
      email: users.email,
      phone: users.phone,
      name: users.name,
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(
      and(
        isNull(users.deletedAt),
        eq(users.status, 'active'),
        isNull(roles.deletedAt),
        eq(roles.name, 'Admin'),
      ),
    )
}

export function createQuotationUsecase(
  repo: IQuotationRepo,
  opts?: {
    notifier?: Notifier
    listQuotationRecipients?: () => Promise<NotificationRecipient[]>
  },
): IQuotationUsecase {
  const deps: QuotationUsecaseDeps = {
    repo,
    notifier: opts?.notifier ?? createNotifier(),
    listQuotationRecipients: opts?.listQuotationRecipients ?? defaultListQuotationRecipients,
  }

  return {
    create: (req) => withSpan('QuotationUsecase.create', () => createQuotation(deps, req)),
    findById: (id) => withSpan('QuotationUsecase.findById', () => findQuotationById(deps, id)),
    findList: (req) => withSpan('QuotationUsecase.findList', () => findQuotationList(deps, req)),
    updateStatus: (req) =>
      withSpan('QuotationUsecase.updateStatus', () => updateQuotationStatus(deps, req)),
    assignProject: (req) =>
      withSpan('QuotationUsecase.assignProject', () => assignProject(deps, req)),
  }
}

export default createQuotationUsecase
