import pino from "pino";
import type { LogContext } from "./types";

const isDev = Bun.env.NODE_ENV === "development" || Bun.env.NODE_ENV === "test";

export function createLogger(context: LogContext = {}) {
  return pino({
    level: Bun.env.LOG_LEVEL || (isDev ? "debug" : "info"),
    base: isDev ? undefined : { pid: process.pid },
    transport: isDev
      ? {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "HH:MM:ss",
            ignore: "pid,hostname",
          },
        }
      : undefined,
    formatters: {
      level(label) {
        return { level: label };
      },
    },
    timestamp: pino.stdTimeFunctions.isoTime,
    mixin() {
      return context;
    },
  });
}

export type Logger = ReturnType<typeof createLogger>;

// Root logger for application-level logs (startup, shutdown)
export const logger = createLogger({ module: "app" });

// Create child logger with bound context
export function childLogger(context: LogContext) {
  return logger.child(context);
}
