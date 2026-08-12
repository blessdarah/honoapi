import { createMiddleware } from "hono/factory";
import { jwt } from "hono/jwt";
import { env } from "../lib/config/env";
import { redis } from "../lib/queue/redis";
import { getUserRoles } from "../modules/auth/auth.cache";
import type { JwtUser } from "../lib/types/context";

export const PUBLIC_PATHS = [
    "/api/ping",
    "/api/v1/auth/register",
    "/api/v1/auth/login",
    "/api/v1/auth/refresh",
    "/api/v1/auth/forgot-password",
    "/api/v1/auth/reset-password",
    "/api/v1/auth/verify-email",
    "/api/v1/auth/resend-verification",
    "/api/v1/auth/request-invalidate",
    "/api/v1/auth/invalidate-sessions",
    "/api/openapi",
    "/api/docs",
];

const jwtMiddleware = jwt({ secret: env.JWT_SECRET, alg: "HS256" });

export const authMiddleware = createMiddleware(async (c, next) => {
    if (PUBLIC_PATHS.includes(c.req.path)) {
        return await next();
    }

    return jwtMiddleware(c, async () => {
        const payload = c.get("jwtPayload");
        const jwtUser: JwtUser = {
            sub: payload.sub as string,
            email: payload.email as string,
        };
        c.set("user", jwtUser);

        const db = c.get("db");
        const roles = await getUserRoles(redis, db, jwtUser.sub);
        c.set("roles", roles);

        await next();
    });
});

