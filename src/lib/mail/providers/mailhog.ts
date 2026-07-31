import nodemailer from "nodemailer";
import type { MailProvider, SendMailOptions, SendMailResult } from "../types";

export class MailHogMailProvider implements MailProvider {
  private transport: nodemailer.Transporter;

  constructor(host: string, port: number) {
    this.transport = nodemailer.createTransport({
      host,
      port,
      secure: false,
      ignoreTLS: true,
    });
  }

  async send(options: SendMailOptions): Promise<SendMailResult> {
    try {
      const info = await this.transport.sendMail({
        from: options.from,
        to: options.to,
        subject: options.subject,
        html: options.html,
      });
      return { id: info.messageId };
    } catch (error) {
      return { error: error as Error };
    }
  }
}
