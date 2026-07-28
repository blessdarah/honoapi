import { describe, it, expect, beforeEach } from "bun:test"
import { registerUser, loginUser, getProfile } from "../actions"
import { resetTestDb } from "../../../test/db"
import { db as testDb } from "../../../db"

const ctx = { db: testDb }

describe("auth actions", () => {
  beforeEach(async () => {
    await resetTestDb()
  })

  it("registers a new user", async () => {
    const user = await registerUser(ctx, {
      email: "test@example.com",
      name: "Test User",
      password: "password123",
    })

    expect(user.email).toBe("test@example.com")
    expect(user.name).toBe("Test User")
    expect(user.password).not.toBe("password123")
    expect(user.role).toBeNull()
  })

  it("throws ConflictError on duplicate email", async () => {
    await registerUser(ctx, { email: "test@example.com", name: "User One", password: "password123" })

    const error = await registerUser(ctx, { email: "test@example.com", name: "User Two", password: "password456" })
      .catch((e) => e)

    expect(error.code).toBe("CONFLICT")
    expect(error.statusCode).toBe(409)
  })

  it("logs in with correct credentials", async () => {
    await registerUser(ctx, { email: "test@example.com", name: "Test User", password: "password123" })

    const result = await loginUser(ctx, { email: "test@example.com", password: "password123" })
    expect(result.token).toBeString()
    expect(result.user.email).toBe("test@example.com")
  })

  it("throws UnauthorizedError on wrong password", async () => {
    await registerUser(ctx, { email: "test@example.com", name: "Test User", password: "password123" })

    const error = await loginUser(ctx, { email: "test@example.com", password: "wrongpassword" }).catch((e) => e)

    expect(error.code).toBe("UNAUTHORIZED")
    expect(error.statusCode).toBe(401)
  })

  it("throws UnauthorizedError on non-existent email", async () => {
    const error = await loginUser(ctx, { email: "nobody@example.com", password: "password123" }).catch((e) => e)

    expect(error.code).toBe("UNAUTHORIZED")
    expect(error.statusCode).toBe(401)
  })

  it("fetches profile by email", async () => {
    const created = await registerUser(ctx, { email: "test@example.com", name: "Test User", password: "password123" })

    const profile = await getProfile(ctx, "test@example.com")
    expect(profile.id).toBe(created.id)
    expect(profile.email).toBe("test@example.com")
  })

  it("throws NotFoundError for missing profile", async () => {
    const error = await getProfile(ctx, "nobody@example.com").catch((e) => e)
    expect(error.code).toBe("NOT_FOUND")
    expect(error.statusCode).toBe(404)
  })
})
