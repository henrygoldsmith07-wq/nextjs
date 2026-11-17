import { getDb } from './db'

async function main() {
  const db = getDb()
  try {
    await db.orm.public.User.upsert({
      create: {
        email: 'alice@prisma.io',
        username: 'alice',
        name: 'Alice',
        posts: (posts) =>
          posts.create([
            {
              title: 'Hello from Next.js on Prisma Compute',
              content: 'This post was inserted by src/prisma/seed.ts.',
              published: true,
            },
          ]),
      },
      update: {},
      conflictOn: { email: 'alice@prisma.io' },
    })

    await db.orm.public.User.upsert({
      create: {
        email: 'marie@prisma.io',
        username: 'marie',
        name: 'Marie',
        posts: (posts) =>
          posts.create([
            {
              title: 'Deploy with Prisma Composer',
              content: 'Push the connected branch to deploy with Composer.',
              published: true,
            },
          ]),
      },
      update: {},
      conflictOn: { email: 'marie@prisma.io' },
    })
  } finally {
    await db.close()
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
