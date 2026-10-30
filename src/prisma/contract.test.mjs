// Offline sanity checks for the generated Prisma contract artifacts.
// Run with: bun test (or: npm test / node --test src/prisma/contract.test.mjs)
//
// These do not need a database or network access. They catch the common
// failure modes of hand-editing or partially re-emitting the contract:
// mismatched hashes between contract.json and contract.d.ts, and roots that
// point at models that no longer exist.

import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

const HEX64 = /^[0-9a-f]{64}$/

test('contract.json has the expected top-level shape', async () => {
  const contract = require('./contract.json')

  assert.equal(contract.schemaVersion, '1')
  assert.equal(contract.targetFamily, 'sql')
  assert.equal(contract.target, 'postgres')

  assert.equal(typeof contract.profileHash, 'string')
  assert.match(contract.profileHash, HEX64)
  assert.match(contract.storage.storageHash, HEX64)
  assert.match(contract.execution.executionHash, HEX64)
})

test('contract.d.ts declares the same hashes as contract.json', async () => {
  const contract = require('./contract.json')
  const declarations = await readFile(new URL('./contract.d.ts', import.meta.url), 'utf8')

  for (const [declaration, actual] of [
    ['StorageHash', contract.storage.storageHash],
    ['ExecutionHash', contract.execution.executionHash],
    ['ProfileHash', contract.profileHash],
  ]) {
    const match = declarations.match(
      new RegExp(`export type ${declaration} =\\s*\\w+<'([0-9a-f]{64})'>`),
    )
    assert.ok(match, `contract.d.ts is missing the ${declaration} declaration`)
    assert.equal(match[1], actual, `contract.d.ts ${declaration} is out of sync with contract.json`)
  }
})

test('every root points at an existing model', async () => {
  const contract = require('./contract.json')

  const namespaces = contract.domain.namespaces
  assert.ok(namespaces, 'contract.json is missing domain.namespaces')

  for (const [rootName, root] of Object.entries(contract.roots)) {
    assert.ok(root && typeof root === 'object', `root ${rootName} must be an object`)
    const { model, namespace } = root
    const models = namespaces[namespace]?.models
    assert.ok(models, `root ${rootName} points at unknown namespace ${namespace}`)
    assert.ok(
      model in models,
      `root ${rootName} points at model ${model}, which is missing from namespace ${namespace}`,
    )
  }
})

test('contract.prisma declares the models used by the app', async () => {
  const source = await readFile(new URL('./contract.prisma', import.meta.url), 'utf8')

  for (const model of ['User', 'Post']) {
    assert.match(
      source,
      new RegExp(`^model ${model} \\{`, 'm'),
      `contract.prisma is missing the ${model} model`,
    )
  }
})

test('.env.example documents DATABASE_URL', async () => {
  const example = await readFile(new URL('../../.env.example', import.meta.url), 'utf8')
  assert.match(example, /^DATABASE_URL=/m)
})

test('GET /api/users explicitly prevents caching both success and error responses', async () => {
  const route = await readFile(new URL('../app/api/users/route.ts', import.meta.url), 'utf8')

  assert.match(route, /export const dynamic = ['"]force-dynamic['"]/)
  assert.equal((route.match(/Cache-Control/g) ?? []).length, 2)
  assert.match(route, /['"]Cache-Control['"]:\s*['"]no-store['"]/)
  assert.match(route, /status: 500, headers: \{\s*['"]Cache-Control['"]: ['"]no-store['"] \}/)
})

test('GET /api/users includes posts and orders users newest first', async () => {
  const route = await readFile(new URL('../app/api/users/route.ts', import.meta.url), 'utf8')

  assert.match(route, /\.orm\.public\.User\.include\(['"]posts['"]\)/)
  assert.match(route, /\.orderBy\(\(user\) => user\.createdAt\.desc\(\)\)/)
  assert.match(route, /\.all\(\)/)
})
