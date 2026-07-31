import { env } from "../config/env";
import type { MailProvider, SendMailFn } from "./types";
import { ResendMailProvider } from "./providers/resend";
import { ConsoleMailProvider } from "./providers/console";
import { MailHogMailProvider } from "./providers/mailhog";

export type MailProviderName = "resend" | "console" | "mailhog" | string;

export function createMailProvider(
  name: MailProviderName = env.MAIL_PROVIDER || "resend",
  apiKey?: string,
): MailProvider {
  switch (name) {
    case "resend":
      return new ResendMailProvider(apiKey || env.RESEND_API_KEY);
    case "console":
      return new ConsoleMailProvider();
    case "mailhog":
      return new MailHogMailProvider(env.MAIL_HOST, Number(env.MAIL_SMTP_PORT));
    default:
      throw new Error(`Unknown mail provider: ${name}`);
  }
}

export function createSendMail(
  provider: MailProvider,
  from: string = env.MAIL_FROM,
): SendMailFn {
  return async (to, subject, html) => {
    return provider.send({ from, to, subject, html });
  };
}

export const mailProvider = createMailProvider();
export const sendMail = createSendMail(mailProvider);

export { ResendMailProvider, ConsoleMailProvider, MailHogMailProvider };
export type {
  MailProvider,
  SendMailFn,
  SendMailOptions,
  SendMailResult,
} from "./types";
