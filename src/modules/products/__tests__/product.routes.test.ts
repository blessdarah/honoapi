import { describe, it, expect, beforeEach, mock } from "bun:test"
import { Hono } from "hono"
import product from "../product.routes"
import { resetTestDb } from "../../../test/db"
import { db as testDb } from "../../../db"
import { errorHandler } from "../../../lib/errors/handler"
import type { JwtUser } from "../../../lib/types/context"

const mockLogger = {
  info: mock(() => {}),
  error: mock(() => {}),
  warn: mock(() => {}),
  debug: mock(() => {}),
  fatal: mock(() => {}),
  trace: mock(() => {}),
  child: mock(function () { return this }),
}

const adminUser: JwtUser = { sub: "admin-id", email: "admin@test.com", role: "admin" }

describe("Product Routes", () => {
  const app = new Hono().basePath("/api")
  app.use(async (c, next) => {
    c.set("db", testDb)
    c.set("logger", mockLogger as any)
    c.set("user", adminUser)
    await next()
  })
  app.onError(errorHandler)
  app.route("/v1/products", product)

  beforeEach(async () => {
    await resetTestDb()
    mock.restore()
  })

  it("GET / returns paginated products", async () => {
    const res = await app.request("/api/v1/products")
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
    expect(body.data).toEqual([])
    expect(body.meta.total).toBe(0)
  })

  it("POST / creates product (admin only)", async () => {
    const res = await app.request("/api/v1/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Test Product", price: 29.99, stock: 10 }),
    })

    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body.success).toBe(true)
    expect(body.data.name).toBe("Test Product")
  })

  it("GET /:id returns product", async () => {
    const createRes = await app.request("/api/v1/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Test Product", price: 29.99 }),
    })
    const { data: created } = await createRes.json()

    const res = await app.request(`/api/v1/products/${created.id}`)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.data.name).toBe("Test Product")
  })

  it("GET /:id returns 404 for missing product", async () => {
    const res = await app.request(`/api/v1/products/${crypto.randomUUID()}`)
    expect(res.status).toBe(404)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe("NOT_FOUND")
  })

  it("PUT /:id updates product (admin only)", async () => {
    const createRes = await app.request("/api/v1/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Old Name", price: 29.99 }),
    })
    const { data: created } = await createRes.json()

    const res = await app.request(`/api/v1/products/${created.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "New Name" }),
    })

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.data.name).toBe("New Name")
  })

  it("DELETE /:id deletes product (admin only)", async () => {
    const createRes = await app.request("/api/v1/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "To Delete", price: 5 }),
    })
    const { data: created } = await createRes.json()

    const res = await app.request(`/api/v1/products/${created.id}`, { method: "DELETE" })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
    expect(body.data).toBeNull()
  })
})
