import { describe, it, expect, beforeEach } from "bun:test";
import { createTestApp } from "../../test/app";
import { resetTestDb } from "../../test/db";
import { signAccessToken, authHeaders } from "../../test/auth";
import { registerUser } from "../../modules/auth/auth.actions";
import { db as testDb } from "../../db";

async function seedUser(email: string, name: string) {
  const user = await registerUser(
    { db: testDb, logger: null },
    { email, name, password: "password12345678" },
  );
  return { user, token: await signAccessToken(user.id, user.email) };
}

describe("auth middleware", () => {
  beforeEach(async () => {
    await resetTestDb();
  });

  it("returns 401 for protected route without token", async () => {
    const { app } = createTestApp();
    const res = await app.request("/api/v1/products");
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.status).toBe(401);
  });

  it("returns 401 for protected route with invalid token", async () => {
    const { app } = createTestApp();
    const res = await app.request("/api/v1/products", {
      headers: { Authorization: "Bearer not-a-valid-jwt" },
    });
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.status).toBe(401);
  });

  it("passes protected route with valid token and resolves roles from DB", async () => {
    const { app } = createTestApp();
    const { token } = await seedUser("admin@test.com", "Admin");

    const res = await app.request("/api/v1/products", {
      headers: authHeaders(token),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.items).toEqual([]);
  });

  it("allows public paths without a token", async () => {
    const { app } = createTestApp();
    const res = await app.request("/api/ping");
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("pong");
  });

  it("returns 403 for non-admin hitting admin-only route", async () => {
    const { app } = createTestApp();
    const { token: adminToken } = await seedUser("admin@test.com", "Admin");

    const createRes = await app.request("/api/v1/products", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders(adminToken) },
      body: JSON.stringify({ name: "Admin Product", price: 10 }),
    });
    const created = await createRes.json();

    const { token: userToken } = await seedUser("user@test.com", "Regular User");
    const res = await app.request(`/api/v1/products/${created.id}`, {
      method: "DELETE",
      headers: authHeaders(userToken),
    });

    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.code).toBe("forbidden");
  });
});
