import { parse, string, url, optional, object, pipe, nonEmpty } from "valibot";

const envSchema = object({
  NODE_ENV: optional(string(), "development"),
  LOG_LEVEL: optional(string(), "info"),
  REDIS_URL: pipe(string(), url()),
  MAIL_PROVIDER: optional(string(), "mailhog"),
  MAIL_HOST: optional(string(), "localhost"),
  MAIL_SMTP_PORT: optional(string(), "1025"),
  RESEND_API_KEY: optional(string(), ""),
  FRONTEND_URL: optional(string(), "http://localhost:3000"),
  MAIL_FROM: optional(string(), "noreply@localhost"),
  DATABASE_URL: pipe(string(), url(), nonEmpty("DATABASE_URL is required")),
  JWT_SECRET: pipe(
    string(),
    nonEmpty("JWT_SECRET environment variable is required"),
  ),
  PORT: optional(string(), "3000"),
  RATE_LIMIT_MAX: optional(string(), "100"),
  RATE_LIMIT_WINDOW_SECONDS: optional(string(), "60"),
});

export const env = parse(envSchema, Bun.env);
