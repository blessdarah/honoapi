import { describe, it, expect, beforeEach } from "bun:test";
import { Hono } from "hono";
import auth from "./users.routes";
import { resetTestDb } from "../../test/db";

describe("Auth Routes", () => {
  const app = new Hono().basePath("/api");
  app.route("/v1/auth", auth);

  beforeEach(async () => {
    await resetTestDb();
  });

  describe("POST /register", () => {
    it("returns 201 with user on valid input", async () => {
      const res = await app.request("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "test@example.com",
          name: "Test User",
          password: "password123",
        }),
      });

      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.user.email).toBe("test@example.com");
      expect(data.user.password).toBeUndefined();
    });

    it("returns 422 for invalid email", async () => {
      const res = await app.request("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "invalid",
          name: "Test User",
          password: "password123",
        }),
      });

      expect(res.status).toBe(422);
    });

    it("returns 409 for duplicate email", async () => {
      await app.request("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "test@example.com",
          name: "Test User",
          password: "password123",
        }),
      });

      const res = await app.request("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "test@example.com",
          name: "Another User",
          password: "password456",
        }),
      });

      expect(res.status).toBe(409);
    });
  });

  describe("POST /login", () => {
    it("returns 200 with token on valid credentials", async () => {
      await app.request("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "test@example.com",
          name: "Test User",
          password: "password123",
        }),
      });

      const res = await app.request("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "test@example.com",
          password: "password123",
        }),
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.token).toBeDefined();
    });

    it("returns 401 for wrong password", async () => {
      await app.request("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "test@example.com",
          name: "Test User",
          password: "password123",
        }),
      });

      const res = await app.request("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "test@example.com",
          password: "wrongpassword",
        }),
      });

      expect(res.status).toBe(401);
    });
  });
});
