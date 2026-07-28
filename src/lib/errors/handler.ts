import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { AppError } from "./app-error";
import { ErrorCode } from "./codes";
import { logger } from "../logger";
import type { ErrorBody } from "../types/response";

export function errorHandler(err: Error, c: Context) {
  const requestLogger = c.get("logger") || logger;

  if (err instanceof AppError) {
    requestLogger.warn({
      message: err.message,
      errorCode: err.code,
      http: { status: err.statusCode },
      path: c.req.path,
      method: c.req.method,
    });
    const body: ErrorBody = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
        details: err.details as ErrorBody["error"]["details"],
      },
    };
    return c.json(body, err.statusCode as any);
  }

  if (err instanceof HTTPException) {
    requestLogger.warn({
      message: err.message,
      http: { status: err.status },
      path: c.req.path,
      method: c.req.method,
    });
    const body: ErrorBody = {
      success: false,
      error: { code: ErrorCode.HTTP_ERROR, message: err.message },
    };
    return c.json(body, err.status as any);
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

  const body: ErrorBody = {
    success: false,
    error: { code: ErrorCode.INTERNAL, message: "Internal Server Error" },
  };
  return c.json(body, 500);
}
