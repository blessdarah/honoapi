import { db } from "../db";
import { redis } from "../lib/queue/redis";
import {
    users,
    refreshTokens,
    verificationTokens,
} from "../modules/auth/auth.schema";
import { products } from "../modules/products/product.schema";

export async function resetTestDb() {
    try {
        await db.delete(verificationTokens);
    } catch (_) {
        /* table may not exist */
    }
    try {
        await db.delete(refreshTokens);
    } catch (_) {
        /* table may not exist */
    }
    await db.delete(products);
    await db.delete(users);
    await redis.flushall();
}
