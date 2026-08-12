import { describe, it, expect, beforeEach } from "bun:test";
import {
    registerUser,
    loginUser,
    getProfile,
    changePassword,
} from "../auth.actions";
import { resetTestDb } from "../../../test/db";
import { db as testDb } from "../../../db";
import { eq } from "drizzle-orm";
import { users } from "../auth.schema";

const ctx = { db: testDb };

async function verifyUser(email: string) {
    await testDb
        .update(users)
        .set({ verifiedAt: new Date() })
        .where(eq(users.email, email));
}

describe("auth actions", () => {
    beforeEach(async () => {
        await resetTestDb();
    });

    it("registers a new user", async () => {
        const user = await registerUser(ctx, {
            email: "test@example.com",
            name: "Test User",
            password: "password12345678",
        });

        expect(user.email).toBe("test@example.com");
        expect(user.name).toBe("Test User");
        expect(user.password).not.toBe("password12345678");
        expect(user.role).toBe("admin");
        expect(user.verifiedAt).toBeNull();
    });

    it("throws on duplicate email", async () => {
        await registerUser(ctx, {
            email: "test@example.com",
            name: "User One",
            password: "password12345678",
        });

        const error = await registerUser(ctx, {
            email: "test@example.com",
            name: "User Two",
            password: "password45678901",
        }).catch((e) => e);

        expect(error.problemDetails.status).toBe(409);
        expect(error.problemDetails.extensions.code).toBe("conflict");
    });

    it("rejects unverified user login", async () => {
        await registerUser(ctx, {
            email: "test@example.com",
            name: "Test User",
            password: "password12345678",
        });

        const error = await loginUser(ctx, {
            email: "test@example.com",
            password: "password12345678",
        }).catch((e) => e);

        expect(error.problemDetails.status).toBe(403);
        expect(error.problemDetails.extensions.code).toBe("email-not-verified");
    });

    it("logs in with correct credentials after verification", async () => {
        await registerUser(ctx, {
            email: "test@example.com",
            name: "Test User",
            password: "password12345678",
        });
        await verifyUser("test@example.com");

        const result = await loginUser(ctx, {
            email: "test@example.com",
            password: "password12345678",
        });

        expect(result.accessToken).toBeString();
        expect(result.refreshToken).toBeString();
        expect(result.expiresIn).toBe(900);
        expect(result.user.email).toBe("test@example.com");
    });

    it("login returns identity-only access token", async () => {
        await registerUser(ctx, {
            email: "test@example.com",
            name: "Test User",
            password: "password12345678",
        });
        await verifyUser("test@example.com");

        const result = await loginUser(ctx, {
            email: "test@example.com",
            password: "password12345678",
        });

        const { verify } = await import("hono/jwt");
        const { env } = await import("../../../lib/config/env");
        const payload = (await verify(
            result.accessToken,
            env.JWT_SECRET,
            "HS256",
        )) as Record<string, unknown>;
        expect(payload.sub).toBe(result.user.id);
        expect(payload.email).toBe("test@example.com");
        expect(payload.role).toBeUndefined();
    });

    it("throws on wrong password", async () => {
        await registerUser(ctx, {
            email: "test@example.com",
            name: "Test User",
            password: "password12345678",
        });
        await verifyUser("test@example.com");

        const error = await loginUser(ctx, {
            email: "test@example.com",
            password: "wrongpassword12345",
        }).catch((e) => e);

        expect(error.problemDetails.status).toBe(401);
        expect(error.problemDetails.extensions.code).toBe("unauthorized");
    });

    it("throws on non-existent email", async () => {
        const error = await loginUser(ctx, {
            email: "nobody@example.com",
            password: "password12345678",
        }).catch((e) => e);

        expect(error.problemDetails.status).toBe(401);
        expect(error.problemDetails.extensions.code).toBe("unauthorized");
    });

    it("fetches profile by email", async () => {
        const created = await registerUser(ctx, {
            email: "test@example.com",
            name: "Test User",
            password: "password12345678",
        });

        const profile = await getProfile(ctx, "test@example.com");
        expect(profile.id).toBe(created.id);
        expect(profile.email).toBe("test@example.com");
    });

    it("throws for missing profile", async () => {
        const error = await getProfile(ctx, "nobody@example.com").catch(
            (e) => e,
        );
        expect(error.problemDetails.status).toBe(404);
        expect(error.problemDetails.extensions.code).toBe("not-found");
    });

    it("changes password and generates new tokens", async () => {
        await registerUser(ctx, {
            email: "test@example.com",
            name: "Test User",
            password: "password12345678",
        });
        await verifyUser("test@example.com");

        const loginResult = await loginUser(ctx, {
            email: "test@example.com",
            password: "password12345678",
        });

        const result = await changePassword(
            ctx,
            loginResult.user.id,
            "password12345678",
            "newpassword12345678",
        );

        expect(result.accessToken).toBeString();
        expect(result.refreshToken).toBeString();
        expect(result.expiresIn).toBe(900);
    });

    it("rejects password change with wrong current password", async () => {
        await registerUser(ctx, {
            email: "test@example.com",
            name: "Test User",
            password: "password12345678",
        });
        await verifyUser("test@example.com");

        const loginResult = await loginUser(ctx, {
            email: "test@example.com",
            password: "password12345678",
        });

        const error = await changePassword(
            ctx,
            loginResult.user.id,
            "wrongpassword",
            "newpassword12345678",
        ).catch((e) => e);

        expect(error.problemDetails.status).toBe(401);
    });
});
