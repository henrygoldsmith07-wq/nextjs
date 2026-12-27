import assert from 'node:assert/strict'
import test from 'node:test'

import {
  displayName,
  formatJoined,
  isTimeoutReason,
  readUsersResponse,
  toUserRow,
  type User,
} from './users.ts'

const user: User = {
  id: 7,
  email: 'alice@prisma.io',
  username: 'alice',
  name: 'Alice',
  createdAt: '2026-01-04T09:30:00.000Z',
  posts: [
    {
      id: 1,
      title: 'Hello',
      content: null,
      published: true,
      createdAt: '2026-01-04T09:30:00.000Z',
    },
  ],
}

test('displayName falls back from name to username to email', () => {
  assert.equal(displayName(user), 'Alice')
  assert.equal(displayName({ ...user, name: '  ' }), 'alice')
  assert.equal(displayName({ ...user, name: null, username: null }), 'alice@prisma.io')
})

test('toUserRow derives the row shown in the console', () => {
  assert.deepEqual(toUserRow(user), {
    key: 7,
    name: 'Alice',
    email: 'alice@prisma.io',
    postCount: 1,
    joined: '4 Jan 2026',
    joinedIso: '2026-01-04T09:30:00.000Z',
  })
})

test('isTimeoutReason only matches a TimeoutError', () => {
  assert.equal(isTimeoutReason(new DOMException('slow', 'TimeoutError')), true)
  assert.equal(isTimeoutReason(new DOMException('cancelled', 'AbortError')), false)
  assert.equal(isTimeoutReason(undefined), false)
})

test('formatJoined handles an invalid date without throwing', () => {
  assert.equal(formatJoined('not a date'), '—')
})

test('formatJoined formats the UTC date regardless of the runtime timezone', () => {
  assert.equal(formatJoined('2026-07-04T23:30:00.000Z'), '4 Jul 2026')
  assert.equal(formatJoined('2026-01-04T00:30:00.000Z'), '4 Jan 2026')
})

test('readUsersResponse returns the user list on success', async () => {
  const response = new Response(JSON.stringify([user]), { status: 200 })
  assert.deepEqual(await readUsersResponse(response), [user])
})

test('readUsersResponse surfaces the API error message', async () => {
  const response = new Response(JSON.stringify({ error: 'Unable to load users right now.' }), {
    status: 503,
  })
  await assert.rejects(readUsersResponse(response), /Unable to load users right now\./)
})

test('readUsersResponse rejects a non-list success body', async () => {
  const response = new Response(JSON.stringify({ users: [] }), { status: 200 })
  await assert.rejects(readUsersResponse(response), /Unexpected response/)
})

test('readUsersResponse rejects rows that are missing the user fields', async () => {
  const response = new Response(JSON.stringify([{ id: 1 }]), { status: 200 })
  await assert.rejects(readUsersResponse(response), /Unexpected response/)
})

test('readUsersResponse rejects a null row and a missing post list', async () => {
  const nullRow = new Response(JSON.stringify([null]), { status: 200 })
  await assert.rejects(readUsersResponse(nullRow), /Unexpected response/)

  const noPosts = new Response(JSON.stringify([{ ...user, posts: undefined }]), { status: 200 })
  await assert.rejects(readUsersResponse(noPosts), /Unexpected response/)
})

test('readUsersResponse rejects a post that is missing its fields', async () => {
  const badPost = new Response(JSON.stringify([{ ...user, posts: [{ id: 1 }] }]), { status: 200 })
  await assert.rejects(readUsersResponse(badPost), /Unexpected response/)
})
