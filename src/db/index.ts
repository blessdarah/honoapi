import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { env } from '../common/config/env'
import * as schema from './schema'

export function createDb(url: string = env.DATABASE_URL) {
  const client = postgres(url)
  const db = drizzle(client, { schema })
  return { client, db }
}

export const { db, client } = createDb()
