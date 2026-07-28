import { describe, it, expect, beforeEach, mock } from "bun:test"
import { Hono } from "hono"
import auth from "../auth.routes"
import { resetTestDb } from "../../../test/db"
import { db as testDb } from "../../../db"
import { errorHandler } from "../../../lib/errors/handler"

const app = new Hono().basePath("/api")
app.use(async (c, next) => {
  c.set("db", testDb)
  const mockLog = { info: mock(() => {}), error: mock(() => {}), warn: mock(() => {}), debug: mock(() => {}), fatal: mock(() => {}), trace: mock(() => {}), child: mock(function () { return this }) }
  c.set("logger", mockLog as any)
  await next()
})
app.onError(errorHandler)
app.route("/v1/auth", auth)

describe("Auth Routes", () => {
  beforeEach(async () => {
    await resetTestDb()
  })

  it("POST /register returns 201", async () => {
    const res = await app.request("/api/v1/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test@example.com", name: "Bob", password: "password123" }),
    })

    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body.success).toBe(true)
    expect(body.data.user.email).toBe("test@example.com")
    expect(body.data.user.password).toBeUndefined()
  })

  it("POST /register returns 422 for invalid email", async () => {
    const res = await app.request("/api/v1/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "notanemail", name: "Bob", password: "password123" }),
    })

    expect(res.status).toBe(422)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe("VALIDATION_ERROR")
    expect(body.error.details).toHaveProperty("errors")
  })

  it("POST /register returns 409 for duplicate", async () => {
    await app.request("/api/v1/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test@example.com", name: "Bob", password: "password123" }),
    })

    const res = await app.request("/api/v1/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test@example.com", name: "Alice", password: "password456" }),
    })

    expect(res.status).toBe(409)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe("CONFLICT")
  })

  it("POST /login returns token on success", async () => {
    await app.request("/api/v1/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test@example.com", name: "Bob", password: "password123" }),
    })

    const res = await app.request("/api/v1/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test@example.com", password: "password123" }),
    })

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
    expect(body.data.token).toBeString()
  })

  it("POST /login returns 401 for wrong password", async () => {
    await app.request("/api/v1/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test@example.com", name: "Bob", password: "password123" }),
    })

    const res = await app.request("/api/v1/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test@example.com", password: "wrongpassword" }),
    })

    expect(res.status).toBe(401)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe("UNAUTHORIZED")
  })
})
