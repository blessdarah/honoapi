import { Hono } from "hono";
import {
  structuredLogger,
  enrichLoggerWithUser,
} from "./lib/logger/middleware";
import { authMiddleware } from "./middleware/auth";
import { moduleRoutes } from "./modules";
import { db } from "./db";
import { requestId } from "hono/request-id";
import { timeout } from "hono/timeout";
import { openAPIRouteHandler } from "hono-openapi";
import { Scalar } from "@scalar/hono-api-reference";
import { problemDetailsHandler } from "hono-problem-details";
import { specConfig } from "./lib/openapi/config";

export function createApp() {
  const app = new Hono().basePath("/api");

  app.use(requestId());
  app.use(timeout(5000));
  app.use(structuredLogger());

  app.use("*", async (c, next) => {
    c.set("db", db);
    await next();
  });

  app.use("*", authMiddleware);
  app.use("*", enrichLoggerWithUser());

  app.get("/ping", (c) => c.text("pong"));
  app.get("/openapi", openAPIRouteHandler(app, specConfig));
  app.get("/docs", Scalar({ url: "/api/openapi" }));

  for (const { path, routes } of moduleRoutes) {
    app.route(path, routes);
  }

  app.onError((err, c) => {
    const logger = c.get("logger");
    logger?.error({ err, message: "Unhandled error" });
    return problemDetailsHandler({
      includeStack: Bun.env.NODE_ENV === "development",
    })(err, c);
  });

  return app;
}
