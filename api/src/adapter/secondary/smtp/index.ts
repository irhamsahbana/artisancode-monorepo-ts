import nodemailer from 'nodemailer'

import { decryptSecret, systemMailPasswordContext } from '@/common/encryption'
import { env } from '@/config/env'
import logger from '@/config/logger'
import type { IEmailSender, SendEmailReq } from '@/contracts/integration/email.contract'
import type { ISystemMailRepo } from '@/contracts/system_mail.contract'

import { createSystemMailRepo } from '../repository/system_mail/system_mail.repo'

/**
 * System email sender:
 * 1. Uses system SMTP configured in DB (system_mail_settings).
 * 2. Falls back to env SMTP_* values if no DB config exists.
 * 3. Falls back to logging if neither is configured.
 */
export class SystemEmailSender implements IEmailSender {
  private repo: ISystemMailRepo

  constructor(repo?: ISystemMailRepo) {
    this.repo = repo ?? createSystemMailRepo()
  }

  async send(req: SendEmailReq): Promise<void> {
    const dbConfig = await this.repo.get()

    if (dbConfig && dbConfig.encryptedPassword) {
      const password = decryptSecret(
        dbConfig.encryptedPassword,
        systemMailPasswordContext(dbConfig.id),
      )
      const transport = nodemailer.createTransport({
        host: dbConfig.host,
        port: dbConfig.port,
        secure: dbConfig.secure,
        auth: {
          user: dbConfig.username,
          pass: password,
        },
      })

      const from =
        req.from ||
        (dbConfig.fromName
          ? { name: dbConfig.fromName, address: dbConfig.fromAddress || dbConfig.username }
          : dbConfig.fromAddress || dbConfig.username)

      await transport.sendMail({
        from,
        to: req.to,
        subject: req.subject,
        text: req.text,
        html: req.html,
      })
      return
    }

    if (env.SMTP.HOST) {
      const transport = nodemailer.createTransport({
        host: env.SMTP.HOST,
        port: env.SMTP.PORT,
        secure: env.SMTP.SECURE,
        auth: env.SMTP.USER ? { user: env.SMTP.USER, pass: env.SMTP.PASS } : undefined,
      })

      const from = req.from || env.SMTP.FROM || env.SMTP.USER

      await transport.sendMail({
        from,
        to: req.to,
        subject: req.subject,
        text: req.text,
        html: req.html,
      })
      return
    }

    logger.info('E-mail not sent (no system SMTP configured)', {
      label: 'EMAIL',
      data: { to: req.to, subject: req.subject },
    })
  }
}

export function createEmailSender(repo?: ISystemMailRepo): IEmailSender {
  return new SystemEmailSender(repo)
}
