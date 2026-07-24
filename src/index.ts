import { Hono } from "hono";
import { redis } from "./common/queue/redis";
import { mailQueue } from "./common/queue/bullmq";
import { registerWelcomeEmailWorker } from "./modules/users/jobs/welcome-email";
import { client } from "./db";
import { requestId } from "hono/request-id";
import { showRoutes } from "hono/dev";
import { timeout } from "hono/timeout";
import { jwt } from "hono/jwt";
import { HTTPException } from "hono/http-exception";
import { env } from "./common/config/env";
import auth from "./modules/users/users.routes";
import product from "./modules/products/product.routes";
import { JwtUser } from "./common/types/context";
import { structuredLogger, enrichLoggerWithUser } from "./common/logger/middleware";
import { logger } from "./common/logger";

const app = new Hono().basePath("/api");

const PUBLIC_PATHS = ["/api/ping", "/api/v1/auth/register", "/api/v1/auth/login"];

app.use(requestId());
app.use(structuredLogger());
app.use(timeout(5000));

app.use("*", async (c, next) => {
  if (PUBLIC_PATHS.includes(c.req.path)) {
    return next();
  }
  await jwt({ secret: env.JWT_SECRET, alg: "HS256" })(c, next);
  const payload = c.get("jwtPayload");
  c.set("user", payload as JwtUser);
});

// Enrich logger with user context after JWT
app.use("*", enrichLoggerWithUser());

app.get("/ping", (c) => c.text("pong"));

app.route("/v1/auth", auth);
app.route("/v1/products", product);

// Register workers
const workers = [registerWelcomeEmailWorker()];

if (Bun.env.NODE_ENV === "development") {
  logger.info(showRoutes(app), "Route table");
}

app.onError((err, c) => {
  const requestLogger = c.get("logger") || logger;

  if (err instanceof HTTPException) {
    requestLogger.warn({
      message: err.message,
      http: { status: err.status },
      path: c.req.path,
      method: c.req.method,
    });
    return c.json({ message: err.message }, err.status);
  }

  requestLogger.error({
    message: "Unhandled error",
    error: {
      message: err.message,
      stack: err.stack,
      name: err.name,
    },
    path: c.req.path,
    method: c.req.method,
  });

  return c.json({ message: "Internal Server Error" }, 500);
});

// Graceful shutdown
async function shutdown() {
  logger.info("Shutting down...");
  await Promise.all(workers.map((w) => w.close()));
  await mailQueue.close();
  await client.end();
  await redis.quit();
  logger.info("Shutdown complete");
  process.exit(0);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

export default app;
