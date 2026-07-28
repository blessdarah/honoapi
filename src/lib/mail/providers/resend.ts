import { Resend } from "resend";
import type { MailProvider, SendMailOptions, SendMailResult } from "../types";

export class ResendMailProvider implements MailProvider {
  private client: Resend;

  constructor(apiKey: string) {
    this.client = new Resend(apiKey);
  }

  async send(options: SendMailOptions): Promise<SendMailResult> {
    const { data, error } = await this.client.emails.send({
      from: options.from!,
      to: options.to,
      subject: options.subject,
      html: options.html,
    });
    return { id: data?.id, error };
  }
}
