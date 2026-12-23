import assert from 'node:assert/strict'
import test from 'node:test'

import nextConfig from './next.config.ts'

test('disables the X-Powered-By header', () => {
  assert.equal(nextConfig.poweredByHeader, false)
})

test('sends the baseline security headers on every path', async () => {
  assert.equal(typeof nextConfig.headers, 'function')
  const rules = await nextConfig.headers!()
  const rule = rules.find((entry) => entry.source === '/(.*)')
  assert.ok(rule, 'expected a catch-all header rule')

  const headers = Object.fromEntries(rule.headers.map(({ key, value }) => [key.toLowerCase(), value]))
  assert.equal(headers['x-dns-prefetch-control'], 'on')
  assert.equal(headers['strict-transport-security'], 'max-age=63072000; includeSubDomains; preload')
  assert.equal(headers['x-frame-options'], 'SAMEORIGIN')
  assert.equal(
    headers['permissions-policy'],
    'camera=(), microphone=(), geolocation=(), browsing-topics=()',
  )
  assert.equal(headers['x-content-type-options'], 'nosniff')
  assert.equal(headers['referrer-policy'], 'origin-when-cross-origin')
})
