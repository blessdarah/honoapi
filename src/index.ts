import { createApp } from "./app";
import { startAllWorkers } from "./lib/queue/registry";
import { redis } from "./lib/queue/redis";
import { mailQueue } from "./lib/queue/bullmq";
import { client } from "./db";
import { logger } from "./lib/logger";
import { env } from "./lib/config/env";

import "./modules/auth/auth.jobs";

const app = createApp();

const workers = startAllWorkers();

async function shutdown() {
  logger.info("Shutting down...");
  await Promise.all(workers.map((w: any) => w.close()));
  await mailQueue.close();
  await client.end();
  await redis.quit();
  logger.info("Shutdown complete");
  process.exit(0);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

export default { port: parseInt(env.PORT, 10), fetch: app.fetch };
