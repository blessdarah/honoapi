import Redis from 'ioredis'
import { env } from '../config/env'

export function createRedisConnection(url: string = env.REDIS_URL) {
  return new Redis(url, { maxRetriesPerRequest: null })
}

export const redis = createRedisConnection()
