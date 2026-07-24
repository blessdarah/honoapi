import { createLogger } from "./index";
import type { Logger } from "./index";

// Extend Hono's context to include logger
declare module "hono" {
  interface ContextVariableMap {
    logger: Logger;
  }
}

export function structuredLogger() {
  return async (c: any, next: () => Promise<void>) => {
    const requestId = c.get("requestId") || c.req.header("x-request-id") || "unknown";
    const startTime = performance.now();

    // Create logger with request context
    const requestLogger = createLogger({
      requestId,
      module: "http",
    });

    // Attach logger to context for use in routes
    c.set("logger", requestLogger);

    await next();

    const duration = Math.round(performance.now() - startTime);
    const status = c.res.status;

    // Log completed request (use enriched logger if available)
    const log = c.get("logger") || requestLogger;
    log.info({
      message: "Request completed",
      http: {
        method: c.req.method,
        path: c.req.path,
        status,
        duration,
        userAgent: c.req.header("user-agent"),
        ip: c.req.header("x-forwarded-for") || c.req.header("x-real-ip"),
      },
    });
  };
}

// Middleware to enrich logger with user context after JWT
export function enrichLoggerWithUser() {
  return async (c: any, next: () => Promise<void>) => {
    await next();

    // After JWT runs, enrich logger with userId if available
    const user = c.get("user");
    if (user) {
      const baseLogger = c.get("logger");
      if (baseLogger) {
        const enrichedLogger = baseLogger.child({ userId: user.id, email: user.email });
        c.set("logger", enrichedLogger);
      }
    }
  };
}
