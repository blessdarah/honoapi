import { Resend } from 'resend'
import { env } from '../config/env'

export const mailer = new Resend(env.RESEND_API_KEY)

export async function sendMail(to: string, subject: string, html: string) {
  return mailer.emails.send({
    from: env.MAIL_FROM,
    to,
    subject,
    html,
  })
}
