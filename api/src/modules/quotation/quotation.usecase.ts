import { withSpan } from '@artisancode/observability'

import { IQuotationRepo, IQuotationUsecase } from '@/contracts/quotation.contract'
import * as Entity from '@/entities/quotation.entity'

import { assignProject } from './quotation.usecase/assign-project'
import { createQuotation } from './quotation.usecase/create'
import { findQuotationById } from './quotation.usecase/find-by-id'
import { findQuotationList } from './quotation.usecase/find-list'
import { updateQuotationStatus } from './quotation.usecase/update-status'

export interface QuotationUsecaseDeps {
  repo: IQuotationRepo
}

// Forward-only lock: new -> in_review -> responded. responded is terminal.
export const ALLOWED_TRANSITIONS: Record<Entity.QuotationStatus, Entity.QuotationStatus[]> = {
  new: ['in_review'],
  in_review: ['responded'],
  responded: [],
}

export function createQuotationUsecase(repo: IQuotationRepo): IQuotationUsecase {
  const deps: QuotationUsecaseDeps = { repo }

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
