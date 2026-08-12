# HonoAPI

Bun + Hono REST API with Postgres (Drizzle ORM), Redis (BullMQ), and pluggable mail providers (MailHog / Resend / console).

## Prerequisites

- [Bun](https://bun.sh) >= 1.3
- [Docker](https://www.docker.com) with Docker Compose

## Setup

```sh
bun install
```

## Run the full dev stack with Docker

Start Postgres, Redis, MailHog, and the API with one command:

```sh
docker compose up --build
# or, detached:
bun run docker:up
```

The API runs database migrations on startup. Stop the stack with:

```sh
bun run docker:down
```

### Services

| Service  | URL                      |
| -------- | ------------------------ |
| API      | http://localhost:3000    |
| MailHog  | http://localhost:8025    |
| MailHog | SMTP :1025               |

## Run without Docker

For a plain host run (services must be running on `localhost`):

```sh
bun run dev
```

## Tests

Tests run **from the host** against the containerized Postgres and Redis (see `src/test/setup.ts` for the `localhost` defaults). The Compose stack must be up first:

```sh
bun run docker:up
bun run db:test:setup   # creates honoapi_test and pushes the schema
bun test --serial       # the test script already passes --serial
```

- Tests use the real Redis + BullMQ `mail` queue and real Postgres — no fakes.
- The suite runs serially (`--serial`) so the real-Redis flush between tests (`resetTestDb()` calls `redis.flushall()`) does not race across files.
- `MAIL_PROVIDER=console` in tests avoids an SMTP dependency; mail jobs are enqueued to the real queue but no worker runs in tests.

## Deploy to Laravel Cloud

Laravel Cloud detects this repo as a **Bun** runtime application (via `bun.lock` and `bunfig.toml`) and starts it with `bun run start`.

### Environment → Deployments

- **Build command**: `bun install`
- **Deploy command**: `bun run db:migrate` (runs Drizzle migrations before the release goes live)

### Environment variables

Set these in your environment's Variables settings. Custom variables override any values Laravel Cloud injects automatically.

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Connection string from your **Serverless Postgres** resource |
| `REDIS_URL` | Connection string from your **Redis by Upstash** cache resource |
| `JWT_SECRET` | Random string (e.g. `openssl rand -hex 32`) |
| `MAIL_PROVIDER` | `resend` |
| `RESEND_API_KEY` | Your Resend API key |
| `MAIL_FROM` | A verified sender address |
| `FRONTEND_URL` | Your deployed app URL |

`PORT` is injected by Laravel Cloud; it defaults to `3000` otherwise.

### Notes

- BullMQ workers start in-process alongside the web server (`src/index.ts`). Each replica runs its own workers, and scale-to-zero pauses them. For production, consider splitting workers into a dedicated Worker cluster.
- Laravel Cloud builds its own image, so the repo's `Dockerfile` is only used by Docker Compose.

## App structure

```bash
src/
├── app.ts
├── index.ts
├── db/
├── lib/
│   ├── config/
│   ├── queue/        # redis.ts, bullmq.ts, registry.ts
│   ├── mail/         # mail providers
│   └── logger/
├── middleware/
├── modules/
│   ├── auth/
│   ├── products/
│   └── ...
└── test/             # setup.ts, db.ts (resetTestDb), app.ts, auth.ts
```
