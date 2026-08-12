import type { Redis } from "ioredis";
import { eq } from "drizzle-orm";
import { type DrizzleDb } from "../../db";
import { users } from "./auth.schema";

const ROLE_CACHE_PREFIX = "roles:";
const DEFAULT_TTL = 300;

function userCacheKey(userId: string): string {
    return `${ROLE_CACHE_PREFIX}${userId}`;
}

export async function getUserRoles(
    redis: Redis,
    db: DrizzleDb,
    userId: string,
): Promise<string[]> {
    const cached = await redis.get(userCacheKey(userId));
    if (cached) {
        return JSON.parse(cached);
    }

    const [user] = await db
        .select({ role: users.role })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

    const roles: string[] = user?.role ? [user.role] : [];
    await redis.set(
        userCacheKey(userId),
        JSON.stringify(roles),
        "EX",
        DEFAULT_TTL,
    );
    return roles;
}

export async function cacheUserRoles(
    redis: Redis,
    userId: string,
    roles: string[],
    ttl: number = DEFAULT_TTL,
) {
    await redis.set(userCacheKey(userId), JSON.stringify(roles), "EX", ttl);
}

export async function invalidateUserRoles(redis: Redis, userId: string) {
    await redis.del(userCacheKey(userId));
}
