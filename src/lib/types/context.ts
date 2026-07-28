import { DrizzleDb } from "../../db"
import { Logger } from "pino"

export interface AppContext {
  db: DrizzleDb
  logger: Logger
}

export interface JwtUser {
  sub: string
  email: string
  role: string
}

declare module "hono" {
  interface ContextVariableMap {
    user: JwtUser
    db: DrizzleDb
    logger: Logger
  }
}
