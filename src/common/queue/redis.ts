import Redis from 'ioredis'
import { env } from '../config/env'

export const redis = new Redis(env.REDIS_URL)

export function createRedisConnection() {
  return new Redis(env.REDIS_URL, { maxRetriesPerRequest: null })
}
