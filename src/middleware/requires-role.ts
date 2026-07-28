import { createMiddleware } from "hono/factory"
import { ForbiddenError } from "../lib/errors/app-error"

export function requiresRole(...roles: string[]) {
  return createMiddleware(async (c, next) => {
    const user = c.get("user")
    if (!user || !roles.includes(user.role)) {
      throw new ForbiddenError()
    }
    await next()
  })
}
