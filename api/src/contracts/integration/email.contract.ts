export interface SendEmailReq {
  to: string | string[]
  subject: string
  text: string
  html?: string
  from?: { name?: string; address: string } | string
}

export interface IEmailSender {
  send(req: SendEmailReq): Promise<void>
}

export type IEmailService = IEmailSender
