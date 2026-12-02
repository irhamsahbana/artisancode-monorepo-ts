import logger from '@/config/logger'
import * as Entity from '@/entities/quotation.entity'

import { QuotationUsecaseDeps } from '../quotation.usecase'

export async function createQuotation(
  deps: QuotationUsecaseDeps,
  req: Entity.CreateQuotationReq,
): Promise<Entity.QuotationRequest> {
  const created = await deps.repo.create(req)

  if (deps.notifier && deps.listQuotationRecipients) {
    const notifier = deps.notifier
    const listRecipients = deps.listQuotationRecipients
    void (async () => {
      try {
        const recipients = await listRecipients()
        if (recipients.length === 0) return
        await notifier.notify({
          type: 'quotation_requested',
          quotationId: created.id,
          customerName: created.companyName || created.requesterName,
          contactName: created.requesterName,
          phone: created.whatsapp,
          email: created.email,
          message: created.notes,
          itemCount: created.products.length,
          recipients,
        })
      } catch (err) {
        logger.warn('Failed to dispatch quotation_requested notification', {
          quotationId: created.id,
          err: err instanceof Error ? err.message : String(err),
        })
      }
    })()
  }

  return created
}
