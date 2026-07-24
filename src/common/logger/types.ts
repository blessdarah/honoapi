export type LogLevel = "fatal" | "error" | "warn" | "info" | "debug" | "trace";

export interface LogContext {
  requestId?: string;
  userId?: string;
  module?: string;
  [key: string]: unknown;
}

export interface HttpRequestLog {
  method: string;
  path: string;
  status: number;
  duration: number;
  userAgent?: string;
  ip?: string;
}

export interface ErrorLog {
  message: string;
  stack?: string;
  code?: string;
  [key: string]: unknown;
}

export interface BusinessEvent {
  event: string;
  [key: string]: unknown;
}
