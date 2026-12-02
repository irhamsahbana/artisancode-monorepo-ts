import { describe, expect, it, mock } from 'bun:test'

import type { IEmailSender } from '@/contracts/integration/email.contract'
import type { IWhatsAppProvider } from '@/contracts/integration/whatsapp.contract'
import {
  createNotifier,
  renderNotification,
  type NotificationChannel,
} from '@/modules/notification'

describe('renderNotification', () => {
  it('renders quotation_requested and escapes HTML', () => {
    const notice = renderNotification(
      {
        type: 'quotation_requested',
        quotationId: 'q-1',
        customerName: 'PT <script>alert(1)</script>',
        contactName: 'Budi',
        phone: '628123456789',
        email: 'budi@example.com',
        message: 'Butuh & penawaran',
        itemCount: 2,
        recipients: [{ email: 'sales@wika.test', phone: '628111111111' }],
      },
      { webUrl: 'https://crm.wika.test' },
    )

    expect(notice.subject).toContain('PT <script>alert(1)</script>')
    expect(notice.html).not.toContain('<script>')
    expect(notice.html).toContain('&lt;script&gt;')
    expect(notice.html).toContain('#0077B6')
    expect(notice.html).toContain('https://crm.wika.test/quotations')
    expect(notice.whatsappText).toContain('PT <script>alert(1)</script>')
  })

  it('renders account_credentials_changed with previousEmail when provided', () => {
    const notice = renderNotification(
      {
        type: 'account_credentials_changed',
        userId: 'u-1',
        userName: 'Siti',
        toEmail: 'new@wika.test',
        previousEmail: 'old@wika.test',
        changedFields: ['email', 'password'],
        changedAt: new Date('2026-12-03T10:00:00Z'),
      },
      { webUrl: 'https://crm.wika.test' },
    )

    expect(notice.text).toContain('email dan password')
    expect(notice.text).toContain('old@wika.test')
    expect(notice.html).toContain('new@wika.test')
    expect(notice.whatsappText).toContain('Siti')
  })

  it('renders broadcast_finished and clearly highlights failures when failedCount > 0', () => {
    const withFailures = renderNotification(
      {
        type: 'broadcast_finished',
        templateId: 't-1',
        templateName: 'Promo Q4',
        toEmail: 'admin@wika.test',
        userName: 'Admin',
        sentCount: 8,
        failedCount: 2,
        totalCount: 10,
        finishedAt: new Date('2026-12-03T10:00:00Z'),
      },
      { webUrl: 'https://crm.wika.test' },
    )
    expect(withFailures.subject).toContain('2 Gagal')
    expect(withFailures.text).toContain('Berhasil terkirim: 8')
    expect(withFailures.text).toContain('Gagal terkirim: 2')

    const allOk = renderNotification(
      {
        type: 'broadcast_finished',
        templateId: 't-1',
        templateName: 'Promo Q4',
        toEmail: 'admin@wika.test',
        userName: 'Admin',
        sentCount: 10,
        failedCount: 0,
        totalCount: 10,
        finishedAt: new Date('2026-12-03T10:00:00Z'),
      },
      { webUrl: 'https://crm.wika.test' },
    )
    expect(allOk.subject).not.toContain('Gagal')
    expect(allOk.text).toContain('Semua pesan berhasil dikirim')
  })
})

describe('createNotifier', () => {
  it('skips email and whatsapp silently when unconfigured / disconnected', async () => {
    const notifier = createNotifier({
      getSystemEmailSender: async () => null,
      getWhatsAppProvider: async () =>
        ({
          listDevices: async () => [
            { id: 'dev-1', isConnected: false, isLoggedIn: false, jid: '', isPrimary: true },
          ],
          sendTextMessage: mock(async () => ({ messageId: 'x' })),
        }) as unknown as IWhatsAppProvider,
    })

    await expect(
      notifier.notify({
        type: 'broadcast_finished',
        templateId: 't-1',
        templateName: 'Promo',
        toEmail: 'admin@wika.test',
        phone: '628123456789',
        userName: 'Admin',
        sentCount: 5,
        failedCount: 0,
        totalCount: 5,
        finishedAt: new Date(),
      }),
    ).resolves.toBeUndefined()
  })

  it('sends to both new and previous email on account_credentials_changed and skips whatsapp without phone', async () => {
    const sentEmails: { to: string | string[] }[] = []
    const sendEmail = mock(async (req: { to: string | string[] }) => {
      sentEmails.push(req)
    })
    const sendWa = mock(async () => ({ messageId: 'wa-1' }))

    const notifier = createNotifier({
      getSystemEmailSender: async () => ({ send: sendEmail }) as IEmailSender,
      getWhatsAppProvider: async () =>
        ({
          listDevices: async () => [
            { id: 'dev-1', isConnected: true, isLoggedIn: true, jid: 'jid', isPrimary: true },
          ],
          sendTextMessage: sendWa,
        }) as unknown as IWhatsAppProvider,
      publicWebUrl: 'https://crm.wika.test',
    })

    await notifier.notify({
      type: 'account_credentials_changed',
      userId: 'u-1',
      userName: 'Admin',
      toEmail: 'new@wika.test',
      previousEmail: 'old@wika.test',
      phone: null,
      changedFields: ['email'],
      changedAt: new Date(),
    })

    expect(sendEmail).toHaveBeenCalledTimes(1)
    expect(sentEmails[0]?.to).toEqual(['new@wika.test', 'old@wika.test'])
    expect(sendWa).not.toHaveBeenCalled()
  })

  it('swallows channel errors so callers never fail', async () => {
    const failingChannel: NotificationChannel = {
      name: 'email',
      send: async () => {
        throw new Error('SMTP exploded')
      },
    }
    const okChannel: NotificationChannel = {
      name: 'whatsapp',
      send: mock(async () => {}),
    }

    const notifier = createNotifier({
      channels: { email: failingChannel, whatsapp: okChannel },
    })

    await expect(
      notifier.notify({
        type: 'quotation_requested',
        quotationId: 'q-1',
        customerName: 'PT Test',
        contactName: 'Andi',
        phone: '6281234',
        itemCount: 1,
        recipients: [{ email: 'a@b.com', phone: '6281234' }],
      }),
    ).resolves.toBeUndefined()

    expect(okChannel.send).toHaveBeenCalledTimes(1)
  })
})
