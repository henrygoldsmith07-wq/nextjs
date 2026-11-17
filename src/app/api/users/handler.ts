const noStore = { 'Cache-Control': 'no-store' }

export type LoadUsers = () => Promise<unknown[]>

export function createUsersHandler(loadUsers: LoadUsers) {
  return async function GET() {
    try {
      const users = await loadUsers()
      return Response.json(users, { headers: noStore })
    } catch (error) {
      console.error('Failed to load users', error)
      return Response.json(
        { error: 'Unable to load users right now.' },
        { status: 503, headers: noStore },
      )
    }
  }
}
