import { Hono } from "hono"

export function createTestApp() {
  return new Hono().basePath("/api")
}
