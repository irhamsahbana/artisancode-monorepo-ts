import { describe, expect, it, mock } from 'bun:test'

import type { IQuotationRepo } from '@/contracts/quotation.contract'
import { createFakeNotifier } from '@/modules/notification'
import { createQuotationUsecase } from '@/modules/quotation/quotation.usecase'

describe('QuotationUsecase notification trigger', () => {
  it('fires quotation_requested when a new RFQ is created', async () => {
    const repo = {
      create: mock(async (req) => ({
        id: 'q-1',
        title: req.title ?? null,
        projectId: req.projectId ?? null,
        topic: req.topic ?? null,
        requesterName: req.requesterName,
        companyName: req.companyName ?? null,
        whatsapp: req.whatsapp,
        email: req.email ?? null,
        products: req.products ?? [],
        notes: req.notes ?? null,
        status: 'new' as const,
        createdAt: new Date(),
      })),
    } as unknown as IQuotationRepo

    const { notifier, events } = createFakeNotifier()
    const usecase = createQuotationUsecase(repo, {
      notifier,
      listQuotationRecipients: async () => [
        { email: 'sales@wika.test', phone: '628123456789', name: 'Sales' },
      ],
    })

    await usecase.create({
      requesterName: 'Budi',
      companyName: 'PT Konstruksi',
      whatsapp: '62812345',
      email: 'budi@konstruksi.test',
      products: [{ productName: 'Tiang Pancang' }],
    })

    // Allow microtask queue for fire-and-forget async lookup + notify
    await new Promise((r) => setTimeout(r, 0))

    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({
      type: 'quotation_requested',
      quotationId: 'q-1',
      customerName: 'PT Konstruksi',
      contactName: 'Budi',
      itemCount: 1,
    })
  })
})
