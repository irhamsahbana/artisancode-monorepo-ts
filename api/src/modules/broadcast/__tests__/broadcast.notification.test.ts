import { describe, expect, it, mock } from 'bun:test'

import type { IBroadcastRepo } from '@/contracts/broadcast.contract'
import { createFakeNotifier } from '@/modules/notification'

describe('Broadcast notification payload', () => {
  it('can record broadcast_finished event with sent and failed counts via fake notifier', async () => {
    const { notifier, events } = createFakeNotifier()
    const repo = {
      recordSend: mock(async () => {}),
    } as unknown as IBroadcastRepo

    await repo.recordSend('tpl-1', [])
    await notifier.notify({
      type: 'broadcast_finished',
      templateId: 'tpl-1',
      templateName: 'Promo Q4',
      toEmail: 'admin@wika.test',
      phone: '628123456789',
      userName: 'Admin',
      sentCount: 3,
      failedCount: 1,
      totalCount: 4,
      finishedAt: new Date(),
    })

    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({
      type: 'broadcast_finished',
      sentCount: 3,
      failedCount: 1,
      totalCount: 4,
    })
  })
})
