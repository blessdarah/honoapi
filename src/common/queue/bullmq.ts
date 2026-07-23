import { Queue } from 'bullmq'
import { createRedisConnection } from './redis'

export const mailQueue = new Queue('mail', {
  connection: createRedisConnection(),
})

export { Worker } from 'bullmq'
