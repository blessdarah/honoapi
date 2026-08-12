// Test environment setup - runs before all tests via bunfig.toml preload
Bun.env.DATABASE_URL = Bun.env.DATABASE_URL || "postgres://postgres:testuser@localhost:5432/honoapi_test"
Bun.env.JWT_SECRET = Bun.env.JWT_SECRET || "test-secret-key-for-testing-only"
Bun.env.REDIS_URL = Bun.env.REDIS_URL || "redis://localhost:6379"
Bun.env.MAIL_PROVIDER = Bun.env.MAIL_PROVIDER || "console"
Bun.env.MAIL_FROM = Bun.env.MAIL_FROM || "test@example.com"
Bun.env.NODE_ENV = "test"
