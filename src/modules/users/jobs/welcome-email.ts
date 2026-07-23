import { Worker } from "bullmq";
import { sendMail } from "../../../common/mail/mailer";
import { createRedisConnection } from "../../../common/queue/redis";

export interface WelcomeEmailData {
  userId: string;
  email: string;
  name: string;
}

export function registerWelcomeEmailWorker(): Worker<WelcomeEmailData> {
  return new Worker<WelcomeEmailData>(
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
}
