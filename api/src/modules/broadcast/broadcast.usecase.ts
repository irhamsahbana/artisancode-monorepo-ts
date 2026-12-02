import { withSpan } from '@artisancode/observability'

import { IBroadcastRepo, IBroadcastUsecase } from '@/contracts/broadcast.contract'

import { createBroadcastTemplate } from './broadcast.usecase/create-template'
import { deleteBroadcastTemplate } from './broadcast.usecase/delete-template'
import { findBroadcastLogs } from './broadcast.usecase/find-logs'
import { findBroadcastLogsByTemplateId } from './broadcast.usecase/find-logs-by-template-id'
import { findBroadcastTemplateList } from './broadcast.usecase/find-template-list'
import { sendBroadcast } from './broadcast.usecase/send'

export interface BroadcastUsecaseDeps {
  repo: IBroadcastRepo
}

export function createBroadcastUsecase(repo: IBroadcastRepo): IBroadcastUsecase {
  const deps: BroadcastUsecaseDeps = { repo }

  return {
    createTemplate: (req) =>
      withSpan('BroadcastUsecase.createTemplate', () => createBroadcastTemplate(deps, req)),
    findTemplateList: (page, perPage) =>
      withSpan('BroadcastUsecase.findTemplateList', () =>
        findBroadcastTemplateList(deps, page, perPage),
      ),
    findLogs: () => withSpan('BroadcastUsecase.findLogs', () => findBroadcastLogs(deps)),
    findLogsByTemplateId: (templateId) =>
      withSpan('BroadcastUsecase.findLogsByTemplateId', () =>
        findBroadcastLogsByTemplateId(deps, templateId),
      ),
    deleteTemplate: (id) =>
      withSpan('BroadcastUsecase.deleteTemplate', () => deleteBroadcastTemplate(deps, id)),
    send: (req) => withSpan('BroadcastUsecase.send', () => sendBroadcast(deps, req)),
  }
}

export default createBroadcastUsecase
