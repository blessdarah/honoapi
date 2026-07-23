import { Hono } from "hono";
import { redis } from "./common/queue/redis";
import { mailQueue } from "./common/queue/bullmq";
import { registerWelcomeEmailWorker } from "./modules/users/jobs/welcome-email";
import { client } from "./db";
import { requestId } from "hono/request-id";
import { showRoutes } from "hono/dev";
import { logger } from "hono/logger";
import { timeout } from "hono/timeout";
import auth from "./modules/users/users.routes";
import { HTTPException } from "hono/http-exception";

const app = new Hono().basePath("/api");

app.use(requestId());
app.use(logger());
app.use(timeout(5000));

app.route("/v1/auth", auth);

app.get("/v1/hello", (c) => {
  return c.json({ message: "Hello Hono!" });
});

// Register workers
const workers = [registerWelcomeEmailWorker()];

if (Bun.env.NODE_ENV === "development") {
  console.log(showRoutes(app));
}

app.onError((err, c) => {
  if (err instanceof HTTPException) {
    return c.json({ message: err.message }, err.status);
  }
  console.error(err);
  return c.json({ message: "Internal Server Error" }, 500);
});

// Graceful shutdown
async function shutdown() {
  console.log("Shutting down...");
  await Promise.all(workers.map((w) => w.close()));
  await mailQueue.close();
  await client.end();
  await redis.quit();
  process.exit(0);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

export default app;
