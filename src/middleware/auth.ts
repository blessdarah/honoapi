import { createMiddleware } from "hono/factory"
import { jwt } from "hono/jwt"
import { env } from "../lib/config/env"
import type { JwtUser } from "../lib/types/context"

export const PUBLIC_PATHS = [
  "/api/ping",
  "/api/v1/auth/register",
  "/api/v1/auth/login",
  "/api/openapi",
  "/api/docs",
]

const jwtMiddleware = jwt({ secret: env.JWT_SECRET, alg: "HS256" })

export const authMiddleware = createMiddleware(async (c, next) => {
  if (PUBLIC_PATHS.includes(c.req.path)) {
    return await next()
  }

  return jwtMiddleware(c, async () => {
    const payload = c.get("jwtPayload")
    c.set("user", payload as JwtUser)
    await next()
  })
})
