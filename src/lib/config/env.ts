import { parse, string, url, optional, object, pipe, nonEmpty } from "valibot";

const envSchema = object({
  NODE_ENV: optional(string(), "development"),
  REDIS_URL: pipe(string(), url()),
  MAIL_PROVIDER: optional(string(), "resend"),
  RESEND_API_KEY: optional(string(), ""),
  MAIL_FROM: optional(string(), "noreply@localhost"),
  DATABASE_URL: pipe(string(), url(), nonEmpty()),
  JWT_SECRET: pipe(string(), nonEmpty()),
  PORT: optional(string(), "3000"),
  RATE_LIMIT_MAX: optional(string(), "100"),
  RATE_LIMIT_WINDOW_SECONDS: optional(string(), "60"),
});

export const env = parse(envSchema, Bun.env);
