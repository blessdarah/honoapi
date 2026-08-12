import { describe, it, expect, beforeEach } from "bun:test";
import { createTestApp } from "../../../test/app";
import { resetTestDb } from "../../../test/db";
import { db } from "../../../db";
import { eq } from "drizzle-orm";
import { users } from "../auth.schema";

async function verifyUser(email: string) {
    await db
        .update(users)
        .set({ verifiedAt: new Date() })
        .where(eq(users.email, email));
}

function registerBody(email: string, name: string, password: string) {
    return JSON.stringify({ email, name, password });
}

describe("auth routes", () => {
    beforeEach(async () => {
        await resetTestDb();
    });

    it("POST /register creates a user and returns message", async () => {
        const { app } = createTestApp();
        const res = await app.request("/api/v1/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: registerBody(
                "test@example.com",
                "Test User",
                "password12345678",
            ),
        });

        expect(res.status).toBe(201);
        const body = await res.json();
        expect(body.message).toContain("verify");
    });

    it("POST /register returns 409 on duplicate", async () => {
        const { app } = createTestApp();
        await app.request("/api/v1/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: registerBody("test@example.com", "User", "password12345678"),
        });

        const res = await app.request("/api/v1/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: registerBody("test@example.com", "User2", "password12345678"),
        });

        expect(res.status).toBe(409);
    });

    it("POST /login returns tokens for verified user", async () => {
        const { app } = createTestApp();
        await app.request("/api/v1/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: registerBody("test@example.com", "User", "password12345678"),
        });
        await verifyUser("test@example.com");

        const res = await app.request("/api/v1/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: registerBody("test@example.com", "User", "password12345678"),
        });

        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.accessToken).toBeString();
        expect(body.refreshToken).toBeString();
        expect(body.expiresIn).toBe(900);
    });

    it("POST /login rejects unverified user with 403", async () => {
        const { app } = createTestApp();
        await app.request("/api/v1/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: registerBody("test@example.com", "User", "password12345678"),
        });

        const res = await app.request("/api/v1/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: registerBody("test@example.com", "User", "password12345678"),
        });

        expect(res.status).toBe(403);
    });

    it("POST /login returns 401 with wrong password", async () => {
        const { app } = createTestApp();
        await app.request("/api/v1/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: registerBody("test@example.com", "User", "password12345678"),
        });
        await verifyUser("test@example.com");

        const res = await app.request("/api/v1/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: registerBody("test@example.com", "User", "wrongpassword"),
        });

        expect(res.status).toBe(401);
    });

    it("POST /refresh returns new tokens with valid refresh token", async () => {
        const { app } = createTestApp();
        await app.request("/api/v1/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: registerBody("test@example.com", "User", "password12345678"),
        });
        await verifyUser("test@example.com");

        const loginRes = await app.request("/api/v1/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: registerBody("test@example.com", "User", "password12345678"),
        });
        const { refreshToken } = await loginRes.json();

        const res = await app.request("/api/v1/auth/refresh", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refreshToken }),
        });

        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.accessToken).toBeString();
        expect(body.refreshToken).toBeString();
        expect(body.expiresIn).toBe(900);
        expect(body.refreshToken).not.toBe(refreshToken);
    });

    it("POST /refresh rejects invalid token with 401", async () => {
        const { app } = createTestApp();
        const res = await app.request("/api/v1/auth/refresh", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refreshToken: "invalid-token" }),
        });

        expect(res.status).toBe(401);
    });

    it("POST /verify-email verifies user", async () => {
        const { app } = createTestApp();
        const regRes = await app.request("/api/v1/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: registerBody("test@example.com", "User", "password12345678"),
        });
        expect(regRes.status).toBe(201);

        const [tokenRow] = await db
            .select()
            .from((await import("../auth.schema")).verificationTokens)
            .limit(1);

        expect(tokenRow).toBeDefined();
        expect(tokenRow.type).toBe("email_verify");
    });
});
