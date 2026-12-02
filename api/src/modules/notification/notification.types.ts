export type NotificationChannelName = 'email' | 'whatsapp'

export interface NotificationRecipient {
  email: string
  phone?: string | null
  name?: string
}

export type NotificationEvent =
  | {
      type: 'quotation_requested'
      quotationId: string
      customerName: string
      contactName: string
      phone: string
      email?: string | null
      message?: string | null
      itemCount: number
      recipients: NotificationRecipient[]
    }
  | {
      type: 'account_credentials_changed'
      userId: string
      userName: string
      toEmail: string
      previousEmail?: string | null
      phone?: string | null
      changedFields: ('email' | 'password')[]
      changedAt: Date
    }
  | {
      type: 'broadcast_finished'
      templateId: string
      templateName: string
      toEmail: string
      phone?: string | null
      userName: string
      sentCount: number
      failedCount: number
      totalCount: number
      finishedAt: Date
    }

export interface RenderedNotice {
  subject: string
  text: string
  html: string
  whatsappText: string
}

export interface NotificationChannel {
  name: NotificationChannelName
  send(event: NotificationEvent): Promise<void>
}

export interface Notifier {
  notify(event: NotificationEvent): Promise<void>
}
