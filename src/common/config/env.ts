import { parse, string, url, optional, object, pipe } from 'valibot'

const envSchema = object({
  NODE_ENV: optional(string(), 'development'),
  REDIS_URL: pipe(string(), url()),
  RESEND_API_KEY: string(),
  MAIL_FROM: string(),
  PORT: optional(string(), '3000'),
})

export const env = parse(envSchema, process.env)
