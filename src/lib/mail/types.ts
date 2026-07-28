export interface SendMailOptions {
  to: string | string[];
  subject: string;
  html: string;
  from?: string;
}

export interface SendMailResult {
  id?: string;
  error?: Error | null;
}

export interface MailProvider {
  send(options: SendMailOptions): Promise<SendMailResult>;
}

export type SendMailFn = (
  to: string,
  subject: string,
  html: string,
) => Promise<SendMailResult>;
