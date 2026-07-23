To install dependencies:
```sh
bun install
```

To run:
```sh
bun run dev
```

open http://localhost:3000

# App structure
```bash
src/
├── common/
│   ├── config/
│   │   └── env.ts
│   ├── queue/
│   │   ├── redis.ts
│   │   └── bullmq.ts
│   └── mail/
│       └── mailer.ts
└── modules/
    └── users/
        ├── users.routes.ts
        ├── actions/
        │   └── create-user.ts
        └── jobs/
            └── welcome-email.ts
server.ts
```
