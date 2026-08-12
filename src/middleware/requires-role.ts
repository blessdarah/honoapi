import { createMiddleware } from "hono/factory";
import { problems } from "../lib/errors/problems";

export function requiresRole(...roles: string[]) {
    return createMiddleware(async (c, next) => {
        const userRoles = c.get("roles");
        if (!userRoles || !roles.some((r) => userRoles.includes(r))) {
            throw problems.create("FORBIDDEN", {});
        }
        await next();
    });
}
