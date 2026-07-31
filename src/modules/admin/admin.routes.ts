import { Hono } from "hono";
import { requiresRole } from "../../middleware/requires-role";
import { revokeAllUserTokens } from "../auth/auth.tokens";
import { ok } from "../../lib/response";
import { describeRoute, resolver } from "hono-openapi";
import { MessageResponse } from "../auth/auth.schema";
import { problems } from "../../lib/errors/problems";
import { eq } from "drizzle-orm";
import { users } from "../auth/auth.schema";
import { invalidateUserRoles } from "../auth/auth.cache";
import { redis } from "../../lib/queue/redis";

const admin = new Hono();

admin.delete(
  "/users/:userId/sessions",
  requiresRole("admin"),
  describeRoute({
    tags: ["Admin"],
    summary: "Revoke all sessions for a user",
    operationId: "adminRevokeUserSessions",
    responses: {
      200: {
        description: "Sessions revoked",
        content: { "application/json": { schema: resolver(MessageResponse) } },
      },
      403: { description: "Forbidden" },
      404: { description: "User not found" },
    },
  }),
  async (c) => {
    const userId = c.req.param("userId");
    const [user] = await c.get("db")
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      throw problems.create("NOT_FOUND", { detail: "User not found" });
    }

    await revokeAllUserTokens(c.get("db"), userId);
    await invalidateUserRoles(redis, userId);

    c.get("logger")?.info({
      message: "Admin revoked all user sessions",
      event: "admin.revoke_sessions",
      targetUserId: userId,
    });

    return ok(c, { message: "All sessions revoked for user" });
  },
);

export default admin;
