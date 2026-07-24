import { describe, it, expect, beforeEach } from "bun:test";
import { createUser } from "./create-user";
import { resetTestDb } from "../../../test/db";

describe("createUser", () => {
  beforeEach(async () => {
    await resetTestDb();
  });

  it("creates a user with hashed password", async () => {
    const user = await createUser({
      email: "test@example.com",
      name: "Test User",
      password: "password123",
    });

    expect(user.email).toBe("test@example.com");
    expect(user.name).toBe("Test User");
    expect(user.password).not.toBe("password123");
    expect(user.id).toBeDefined();
  });

  it("throws 409 on duplicate email", async () => {
    await createUser({
      email: "test@example.com",
      name: "Test User",
      password: "password123",
    });

    await expect(
      createUser({
        email: "test@example.com",
        name: "Another User",
        password: "password456",
      })
    ).rejects.toThrow("Account already exists");
  });

  it("creates user with default role", async () => {
    const user = await createUser({
      email: "test@example.com",
      name: "Test User",
      password: "password123",
    });

    expect(user.role).toBeNull();
  });
});
