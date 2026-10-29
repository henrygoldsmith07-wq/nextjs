import { getDb } from '../../../prisma/db'

// Reads from PostgreSQL on every request, so never statically prerender or
// cache this route at build time.
export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const users = await getDb()
      .orm.public.User.include('posts')
      .orderBy((user) => user.createdAt.desc())
      .all()

    return Response.json(users, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('GET /api/users failed:', error)
    return Response.json(
      { error: 'Failed to load users' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}
