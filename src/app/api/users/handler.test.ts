import assert from 'node:assert/strict'
import test from 'node:test'

import { createUsersHandler } from './handler.ts'

test('GET returns users without caching them', async () => {
  const users = [{ id: 1, name: 'Alice' }]
  const GET = createUsersHandler(async () => users)

  const response = await GET()

  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), users)
})

test('GET returns a structured 503 when the database is unavailable', async (t) => {
  const originalError = console.error
  console.error = () => {}
  t.after(() => {
    console.error = originalError
  })

  const GET = createUsersHandler(async () => {
    throw new Error('db down')
  })

  const response = await GET()

  assert.equal(response.status, 503)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), { error: 'Unable to load users right now.' })
})
