import type { Context } from "hono";
import type { PaginationMeta } from "./pagination/types";

export function ok<T>(c: Context, data: T, status = 200) {
    return c.json(data, status as any);
}

export function created<T>(c: Context, data: T) {
    return ok(c, data, 201);
}

export function paginated<T>(c: Context, data: T[], meta: PaginationMeta) {
    return c.json(
        { items: data, meta } satisfies { items: T[]; meta: PaginationMeta },
        200 as any,
    );
}

export function noContent(c: Context) {
    return c.body(null, 204);
}
