import { Worker } from "bullmq";
import { sendMail } from "../../lib/mail/mailer";
import { createRedisConnection } from "../../lib/queue/redis";
import { registerWorker } from "../../lib/queue/registry";

export interface WelcomeEmailData {
  userId: string;
  email: string;
  name: string;
}

export function registerWelcomeEmailWorker(): Worker<WelcomeEmailData> {
  const worker = new Worker<WelcomeEmailData>(
    "mail",
    async (job) => {
      if (job.name === "welcome-email") {
        const { email, name } = job.data;
        await sendMail(
          email,
          `Welcome, ${name}!`,
          `<h1>Welcome, ${name}!</h1><p>Thanks for joining us.</p>`,
        );
      }
    },
    { connection: createRedisConnection(), concurrency: 5 },
  );

  return worker;
}

registerWorker(registerWelcomeEmailWorker);
