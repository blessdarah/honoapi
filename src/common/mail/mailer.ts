import { Resend } from 'resend'
import { env } from '../config/env'

export function createMailer(apiKey: string = env.RESEND_API_KEY) {
  return new Resend(apiKey)
}

export function createSendMail(mailer: Resend, from: string = env.MAIL_FROM) {
  return async function sendMail(to: string, subject: string, html: string) {
    return mailer.emails.send({ from, to, subject, html })
  }
}

export const mailer = createMailer()
export const sendMail = createSendMail(mailer)
