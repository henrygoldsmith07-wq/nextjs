# Prisma Compute Next.js example

This is a Next.js App Router app that uses Prisma 8 with PostgreSQL. Prisma
Composer provisions its database and service, applies its schema, and deploys
it to Prisma Compute.

The app sets `output: "standalone"` in `next.config.ts`, which is the output
shape Prisma Compute expects for Next.js.

## Run locally

```bash
bun install
cp .env.example .env

# Authenticate once, then create a Prisma Postgres database.
bun run compute:login
bun run compute:database:create

# Copy the printed DATABASE_URL into .env.

bun run contract:emit
bun run db:init
bun run db:seed
bun run dev
```

Open [http://localhost:3000](http://localhost:3000). The JSON endpoint at
[http://localhost:3000/api/users](http://localhost:3000/api/users) returns the
seeded users with their posts; if the database is unreachable it responds with
a JSON error body and HTTP status 500.

## Checks

The contract sanity checks are fully offline (no database required):

```bash
bun run test
```

They verify that `src/prisma/contract.json` and `src/prisma/contract.d.ts`
carry the same profile/storage/execution hashes, that every root in the
contract points at a model that still exists, and that the `User` and `Post`
models used by the app are still declared in `src/prisma/contract.prisma`.

## Deploy to Prisma Compute

Connect this repository to Prisma Cloud, then push the branch. The included
GitHub Actions workflow runs Composer, which provisions Prisma Postgres,
applies the Prisma 8 contract, and deploys the Next.js service.

```bash
bun run compute:connect
```

When you change `src/prisma/contract.prisma`, emit the updated contract and
author a migration before pushing:

```bash
bun run contract:emit
bun run migration:plan --name describe-the-change
bun run db:update
```

After connecting, open the running service with:

```bash
bun run compute:open
```

Each push creates a build. To stream the full build log, copy the build ID
from the GitHub check run and run:

```bash
bunx prisma build logs <build-id>
```
