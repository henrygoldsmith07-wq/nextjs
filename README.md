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

Open [http://localhost:3000](http://localhost:3000). The JSON endpoint is
available at [http://localhost:3000/api/users](http://localhost:3000/api/users).
If the database is unavailable, the endpoint responds with a JSON error and
HTTP 503 instead of an HTML error page.

## Tests

The tests need no database. They run TypeScript directly with Node, so
Node 24 or newer is required:

```bash
bun run test
bun run check
bun run typecheck
```

`bun run check` runs the scripted factory checks: all seven security headers
on every path with `X-Powered-By` off, the users panel imported and rendered by
the home page, every light colour token redefined in the dark palette, every
`var(--token)` defined, and WCAG AA contrast for the text token pairs in both
modes. It also fails when the docs or the UI name a `bun run` script that is
not in `package.json`, or when a script points at a file that does not exist.

## Deploy to Prisma Compute

Connect this repository to Prisma Cloud, then push to `main`. The included
GitHub Actions workflow runs Composer, which provisions Prisma Postgres,
applies the Prisma 8 contract, and deploys the Next.js service. Other branches
do not deploy automatically; run the workflow manually to create a preview.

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

Each push to `main` creates a build. To stream the full build log, copy the
build ID from the GitHub check run and run:

```bash
bunx prisma build logs <build-id>
```

## Security headers

`next.config.ts` disables the `X-Powered-By` header and sends the baseline
security headers (`X-Content-Type-Options`, `X-Frame-Options`,
`Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security` and
`X-DNS-Prefetch-Control`) on every response.
