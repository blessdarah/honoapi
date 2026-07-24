import { describe, it, expect, beforeEach } from "bun:test";
import { getUserByEmail } from "./get-user";
import { createUser } from "./create-user";
import { resetTestDb } from "../../../test/db";

describe("getUserByEmail", () => {
  beforeEach(async () => {
    await resetTestDb();
  });

  it("returns user by email", async () => {
    await createUser({
      email: "test@example.com",
      name: "Test User",
      password: "password123",
    });

    const user = await getUserByEmail("test@example.com");

    expect(user).toBeDefined();
    expect(user.email).toBe("test@example.com");
    expect(user.name).toBe("Test User");
  });

  it("throws 404 for nonexistent email", async () => {
    await expect(
      getUserByEmail("nonexistent@example.com")
    ).rejects.toThrow("User not found");
  });
});
