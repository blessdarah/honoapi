import { createMiddleware } from "hono/factory";
import { redis } from "../lib/queue/redis";
import { env } from "../lib/config/env";
import { problems } from "../lib/errors/problems";

const DEFAULT_MAX = parseInt(env.RATE_LIMIT_MAX || "100", 10);
const DEFAULT_WINDOW = parseInt(env.RATE_LIMIT_WINDOW_SECONDS || "60", 10);

export function rateLimiter(max = DEFAULT_MAX, windowSeconds = DEFAULT_WINDOW) {
    return createMiddleware(async (c, next) => {
        const key = `ratelimit:${c.req.header("x-forwarded-for") || c.req.header("x-real-ip") || "anonymous"}`;

        const current = await redis.incr(key);
        if (current === 1) {
            await redis.expire(key, windowSeconds);
        }

        if (current > max) {
            throw problems.create("TOO_MANY_REQUESTS", {});
        }

        c.res.headers.set("X-RateLimit-Limit", String(max));
        c.res.headers.set(
            "X-RateLimit-Remaining",
            String(Math.max(0, max - current)),
        );

        await next();
    });
}
