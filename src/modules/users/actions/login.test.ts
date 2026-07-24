import { describe, it, expect, beforeEach } from "bun:test";
import { login } from "./login";
import { createUser } from "./create-user";
import { resetTestDb } from "../../../test/db";

describe("login", () => {
  beforeEach(async () => {
    await resetTestDb();
  });

  it("returns a JWT token for valid credentials", async () => {
    await createUser({
      email: "test@example.com",
      name: "Test User",
      password: "password123",
    });

    const token = await login({
      email: "test@example.com",
      password: "password123",
    });

    expect(typeof token).toBe("string");
    expect(token.length).toBeGreaterThan(0);
  });

  it("throws 401 for wrong password", async () => {
    await createUser({
      email: "test@example.com",
      name: "Test User",
      password: "password123",
    });

    await expect(
      login({
        email: "test@example.com",
        password: "wrongpassword",
      })
    ).rejects.toThrow("Invalid email or password");
  });

  it("throws 401 for nonexistent user", async () => {
    await expect(
      login({
        email: "nonexistent@example.com",
        password: "password123",
      })
    ).rejects.toThrow("Invalid email or password");
  });
});
