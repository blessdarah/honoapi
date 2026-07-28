import type { MailProvider, SendMailOptions, SendMailResult } from "../types"

export class ConsoleMailProvider implements MailProvider {
  async send(options: SendMailOptions): Promise<SendMailResult> {
    console.log(`
╔═══════════════════════ EMAIL ═══════════════════════╗
║ From:    ${options.from}
║ To:      ${options.to}
║ Subject: ${options.subject}
╚══════════════════════════════════════════════════════╝
`)
    return { id: `console-${Date.now()}` }
  }
}
