import { DrizzleDb } from "../../db"
import { Logger } from "pino"

export interface AppContext {
  db: DrizzleDb
  logger: Logger
}

export interface JwtUser {
  sub: string
  email: string
}

declare module "hono" {
  interface ContextVariableMap {
    user: JwtUser
    roles: string[]
    db: DrizzleDb
    logger: Logger
  }
}
