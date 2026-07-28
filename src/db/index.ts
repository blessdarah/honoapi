import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { env } from '../lib/config/env'
import * as schema from './schema'

export type DrizzleDb = PostgresJsDatabase<typeof schema>

export function createDb(url: string = env.DATABASE_URL) {
  const client = postgres(url)
  const db = drizzle(client, { schema })
  return { client, db }
}

export const { db, client } = createDb()
