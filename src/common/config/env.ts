import { parse, string, url, optional, object, pipe, nonEmpty } from "valibot";

const envSchema = object({
  NODE_ENV: optional(string(), "development"),
  REDIS_URL: pipe(string(), url()),
  RESEND_API_KEY: string(),
  MAIL_FROM: string(),
  DATABASE_URL: pipe(string(), url(), nonEmpty()),
  JWT_SECRET: pipe(string(), nonEmpty()),
  PORT: optional(string(), "3000"),
});

export const env = parse(envSchema, Bun.env);
