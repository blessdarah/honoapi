import { createLogger } from "./index"
import type { Logger } from "./index"
import { ProblemDetailsError } from "hono-problem-details"

declare module "hono" {
  interface ContextVariableMap {
    logger: Logger
  }
}

export function structuredLogger() {
  return async (c: any, next: () => Promise<void>) => {
    const requestId =
      c.get("requestId") || c.req.header("x-request-id") || "unknown"
    const startTime = performance.now()

    const requestLogger = createLogger({
      requestId,
      module: "http",
    })

    c.set("logger", requestLogger)

    try {
      await next()
    } catch (error) {
      const duration = Math.round(performance.now() - startTime)
      const log = c.get("logger") || requestLogger
      const level = error instanceof ProblemDetailsError ? "warn" : "error"
      log[level]({
        message: "Request failed",
        err: error,
        http: {
          method: c.req.method,
          path: c.req.path,
          duration,
          userAgent: c.req.header("user-agent"),
          ip: c.req.header("x-forwarded-for") || c.req.header("x-real-ip"),
        },
      })
      throw error
    }

    const duration = Math.round(performance.now() - startTime)
    const status = c.res.status

    const log = c.get("logger") || requestLogger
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
    })
  }
}

export function enrichLoggerWithUser() {
  return async (c: any, next: () => Promise<void>) => {
    await next()

    const user = c.get("user")
    if (user) {
      const baseLogger = c.get("logger")
      if (baseLogger) {
        const enrichedLogger = baseLogger.child({
          userId: user.sub,
        })
        c.set("logger", enrichedLogger)
      }
    }
  }
}
