import { describe, it, expect, beforeEach } from "bun:test";
import { registerUser, loginUser, getProfile } from "../auth.actions";
import { resetTestDb } from "../../../test/db";
import { db as testDb } from "../../../db";

const ctx = { db: testDb };

describe("auth actions", () => {
  beforeEach(async () => {
    await resetTestDb();
  });

  it("registers a new user", async () => {
    const user = await registerUser(ctx, {
      email: "test@example.com",
      name: "Test User",
      password: "password123",
    });

    expect(user.email).toBe("test@example.com");
    expect(user.name).toBe("Test User");
    expect(user.password).not.toBe("password123");
    expect(user.role).toBe("admin");
  });

  it("throws on duplicate email", async () => {
    await registerUser(ctx, {
      email: "test@example.com",
      name: "User One",
      password: "password123",
    });

    const error = await registerUser(ctx, {
      email: "test@example.com",
      name: "User Two",
      password: "password456",
    }).catch((e) => e);

    expect(error.problemDetails.status).toBe(409);
    expect(error.problemDetails.extensions.code).toBe("conflict");
  });

  it("logs in with correct credentials", async () => {
    await registerUser(ctx, {
      email: "test@example.com",
      name: "Test User",
      password: "password123",
    });

    const result = await loginUser(ctx, {
      email: "test@example.com",
      password: "password123",
    });
    expect(result.token).toBeString();
    expect(result.user.email).toBe("test@example.com");
  });

  it("throws on wrong password", async () => {
    await registerUser(ctx, {
      email: "test@example.com",
      name: "Test User",
      password: "password123",
    });

    const error = await loginUser(ctx, {
      email: "test@example.com",
      password: "wrongpassword",
    }).catch((e) => e);

    expect(error.problemDetails.status).toBe(401);
    expect(error.problemDetails.extensions.code).toBe("unauthorized");
  });

  it("throws on non-existent email", async () => {
    const error = await loginUser(ctx, {
      email: "nobody@example.com",
      password: "password123",
    }).catch((e) => e);

    expect(error.problemDetails.status).toBe(401);
    expect(error.problemDetails.extensions.code).toBe("unauthorized");
  });

  it("fetches profile by email", async () => {
    const created = await registerUser(ctx, {
      email: "test@example.com",
      name: "Test User",
      password: "password123",
    });

    const profile = await getProfile(ctx, "test@example.com");
    expect(profile.id).toBe(created.id);
    expect(profile.email).toBe("test@example.com");
  });

  it("throws for missing profile", async () => {
    const error = await getProfile(ctx, "nobody@example.com").catch((e) => e);
    expect(error.problemDetails.status).toBe(404);
    expect(error.problemDetails.extensions.code).toBe("not-found");
  });
});
