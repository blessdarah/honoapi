import { createMiddleware } from "hono/factory"
import { problems } from "../lib/errors/problems"

export function requiresRole(...roles: string[]) {
  return createMiddleware(async (c, next) => {
    const user = c.get("user")
    if (!user || !roles.includes(user.role)) {
      throw problems.create("FORBIDDEN", {})
    }
    await next()
  })
}
