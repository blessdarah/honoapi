import { Hono } from "hono";
import {
  structuredLogger,
  enrichLoggerWithUser,
} from "./lib/logger/middleware";
import { timeoutMiddleware } from "./middleware/timeout";
import { authMiddleware } from "./middleware/auth";
import { moduleRoutes } from "./modules";
import { errorHandler } from "./lib/errors/handler";
import { db } from "./db";
import { logger } from "./lib/logger";
import { showRoutes } from "hono/dev";
import { requestId } from "hono/request-id";
import { timeout } from "hono/timeout";

export function createApp() {
  const app = new Hono().basePath("/api");

  app.use(requestId());
  app.use(structuredLogger());
  app.use(timeout(5000));

  app.use("*", async (c, next) => {
    c.set("db", db);
    await next();
  });

  app.use("*", authMiddleware);
  app.use("*", enrichLoggerWithUser());

  app.get("/ping", (c) => c.text("pong"));

  for (const { path, routes } of moduleRoutes) {
    app.route(path, routes);
  }

  if (Bun.env.NODE_ENV === "development") {
    logger.info(showRoutes(app), "Route table");
  }

  app.onError(errorHandler);

  return app;
}
