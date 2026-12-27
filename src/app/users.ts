export type Post = {
  id: number
  title: string
  content: string | null
  published: boolean
  createdAt: string
}

export type User = {
  id: number
  email: string
  username: string | null
  name: string | null
  createdAt: string
  posts: Post[]
}

export type UserRow = {
  key: number
  name: string
  email: string
  postCount: number
  joined: string
  joinedIso: string
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

export function displayName(user: User): string {
  return user.name?.trim() || user.username?.trim() || user.email
}

export function formatJoined(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '—' : dateFormat.format(date)
}

export function toUserRow(user: User): UserRow {
  return {
    key: user.id,
    name: displayName(user),
    email: user.email,
    postCount: user.posts.length,
    joined: formatJoined(user.createdAt),
    joinedIso: user.createdAt,
  }
}

function isPost(value: unknown): value is Post {
  if (!value || typeof value !== 'object') return false
  const post = value as Record<string, unknown>
  return (
    typeof post.id === 'number' &&
    typeof post.title === 'string' &&
    (post.content === null || typeof post.content === 'string') &&
    typeof post.published === 'boolean' &&
    typeof post.createdAt === 'string'
  )
}

function isUser(value: unknown): value is User {
  if (!value || typeof value !== 'object') return false
  const user = value as Record<string, unknown>
  return (
    typeof user.id === 'number' &&
    typeof user.email === 'string' &&
    (user.username === null || typeof user.username === 'string') &&
    (user.name === null || typeof user.name === 'string') &&
    typeof user.createdAt === 'string' &&
    Array.isArray(user.posts) &&
    user.posts.every(isPost)
  )
}

export function isTimeoutReason(reason: unknown): boolean {
  return reason instanceof DOMException && reason.name === 'TimeoutError'
}

export async function readUsersResponse(response: Response): Promise<User[]> {
  const body: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const message =
      body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
        ? body.error
        : 'The request failed.'
    throw new Error(message)
  }

  if (!Array.isArray(body) || !body.every(isUser)) {
    throw new Error('Unexpected response from the API.')
  }
  return body
}
