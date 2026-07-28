import type { Context } from "hono";
import type { Envelope, PaginationMeta } from "./types/response";

export function ok<T>(c: Context, data: T, status = 200) {
  return c.json(
    { success: true as const, data } satisfies Envelope<T>,
    status as any,
  );
}

export function created<T>(c: Context, data: T) {
  return ok(c, data, 201);
}

export function paginated<T>(c: Context, data: T[], meta: PaginationMeta) {
  return c.json(
    { success: true as const, data, meta } satisfies Envelope<T[]>,
    200 as any,
  );
}

export function noContent(c: Context) {
  return c.json(
    { success: true as const, data: null } satisfies Envelope<null>,
    200 as any,
  );
}
