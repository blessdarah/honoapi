import { Hono } from 'hono'
import { env } from './common/config/env'
import { redis } from './common/queue/redis'
import { mailQueue } from './common/queue/bullmq'
import { registerWelcomeEmailWorker } from './modules/users/jobs/welcome-email'

const app = new Hono()

app.get('/', (c) => {
  return c.text('Hello Hono!')
})

// Register workers
const workers = [registerWelcomeEmailWorker()]

// Graceful shutdown
async function shutdown() {
  console.log('Shutting down...')
  await Promise.all(workers.map((w) => w.close()))
  await mailQueue.close()
  await redis.quit()
  process.exit(0)
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)

export default app
