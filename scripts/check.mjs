import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import nextConfig from '../next.config.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path) => readFileSync(join(root, path), 'utf8')

const failures = []
const check = async (name, fn) => {
  try {
    await fn()
    console.log('ok   ' + name)
  } catch (error) {
    failures.push(name)
    console.log('FAIL ' + name + ': ' + error.message)
  }
}

const requiredHeaders = [
  'content-security-policy',
  'x-dns-prefetch-control',
  'strict-transport-security',
  'x-frame-options',
  'permissions-policy',
  'x-content-type-options',
  'referrer-policy',
]

await check('security headers: all seven are sent on every path, X-Powered-By off', async () => {
  const rules = await nextConfig.headers()
  const catchAll = rules.find((rule) => rule.source === '/(.*)')
  assert.ok(catchAll, 'expected a catch-all header rule')
  const headers = new Map(catchAll.headers.map(({ key, value }) => [key.toLowerCase(), value]))
  for (const key of requiredHeaders) assert.ok(headers.get(key), 'missing ' + key)
  assert.equal(nextConfig.poweredByHeader, false, 'poweredByHeader must be false')
})

const pageSource = read('src/app/page.tsx')
const layoutSource = read('src/app/layout.tsx')
await check('dom mount: UsersPanel is imported and rendered by the home page', async () => {
  assert.match(pageSource, /import\s+UsersPanel\s+from\s+['"]\.\/users-panel(\.tsx)?['"]/)
  assert.match(pageSource, /<UsersPanel\b/)
})
await check('dom mount: the root layout renders its children', async () => {
  assert.match(layoutSource, /\{children\}/)
})

const css = read('src/app/page.module.css').replace(/\/\*[\s\S]*?\*\//g, '')
const darkStart = css.search(/@media\s*\(prefers-color-scheme:\s*dark\)\s*\{/)
let dark = ''
let light = css
if (darkStart !== -1) {
  let depth = 0
  let end = css.length
  for (let i = css.indexOf('{', darkStart); i < css.length; i++) {
    if (css[i] === '{') depth++
    if (css[i] === '}') {
      depth--
      if (depth === 0) {
        end = i + 1
        break
      }
    }
  }
  dark = css.slice(darkStart, end)
  light = css.slice(0, darkStart) + css.slice(end)
}

const tokens = (text) => {
  const map = new Map()
  for (const [, name, value] of text.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    map.set(name, value.trim())
  }
  return map
}
const lightTokens = tokens(light)
const darkTokens = tokens(dark)

await check('dark mode: every light token is redefined in the dark palette', async () => {
  assert.ok(darkTokens.size > 0, 'no prefers-color-scheme: dark token block found')
  const missing = [...lightTokens.keys()].filter((name) => !darkTokens.has(name))
  assert.deepEqual(missing, [], 'missing dark values for: ' + missing.join(', '))
})
await check('palette: every var(--token) used in CSS is defined', async () => {
  const used = new Set([...css.matchAll(/var\(--([a-z0-9-]+)\)/g)].map((m) => m[1]))
  const undefinedTokens = [...used].filter((name) => !lightTokens.has(name))
  assert.deepEqual(undefinedTokens, [], 'undefined tokens: ' + undefinedTokens.join(', '))
})

const parseColor = (value) => {
  const hex = value.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join('') : hex[1]
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
  }
  const rgb = value.trim().match(/^rgb\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*\)$/i)
  if (rgb) return [rgb[1], rgb[2], rgb[3]].map(Number)
  return null
}
const luminance = ([r, g, b]) => {
  const channel = (c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}
const contrast = (a, b) => {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (l1 + 0.05) / (l2 + 0.05)
}

const pairs = [
  ['ink', 'bg', 4.5],
  ['ink', 'surface', 4.5],
  ['ink', 'surface-2', 4.5],
  ['muted', 'bg', 4.5],
  ['muted', 'surface', 4.5],
  ['muted', 'surface-2', 4.5],
  ['on-accent', 'accent', 4.5],
  ['ok', 'surface', 4.5],
  ['danger', 'surface', 4.5],
  ['accent', 'surface', 3],
]

for (const [mode, map] of [['light', lightTokens], ['dark', darkTokens]]) {
  await check('contrast: text token pairs meet WCAG AA in ' + mode + ' mode', async () => {
    const low = []
    for (const [fg, bg, min] of pairs) {
      if (!map.has(fg) || !map.has(bg)) continue
      const a = parseColor(map.get(fg))
      const b = parseColor(map.get(bg))
      if (!a || !b) continue
      const ratio = contrast(a, b)
      if (ratio < min) low.push(fg + ' on ' + bg + ' = ' + ratio.toFixed(2) + ' (< ' + min + ')')
    }
    assert.deepEqual(low, [], low.join('; '))
  })
}

const pkg = JSON.parse(read('package.json'))
const scriptNames = new Set(Object.keys(pkg.scripts ?? {}))
const namedSources = [
  ['README.md', read('README.md')],
  ...['src/app/page.tsx', 'src/app/users-panel.tsx', 'src/app/users.ts'].map((path) => [path, read(path)]),
]

await check('artefacts: every "bun run <script>" named in docs or UI exists', async () => {
  const missing = []
  for (const [file, text] of namedSources) {
    for (const [, name] of text.matchAll(/bun run ([a-z0-9:_-]+)/g)) {
      if (!scriptNames.has(name)) missing.push(file + ': bun run ' + name)
    }
  }
  assert.deepEqual(missing, [], 'unknown scripts: ' + missing.join(', '))
})
await check('artefacts: files named inside those scripts exist, and .env.example is present', async () => {
  const missing = []
  for (const [name, command] of Object.entries(pkg.scripts ?? {})) {
    for (const [, file] of String(command).matchAll(/(?:^|\s)((?:src|scripts)\/[\w./-]+\.(?:ts|tsx|mjs|js))/g)) {
      try {
        read(file)
      } catch {
        missing.push(name + ' -> ' + file)
      }
    }
  }
  try {
    read('.env.example')
  } catch {
    missing.push('.env.example')
  }
  assert.deepEqual(missing, [], 'missing artefacts: ' + missing.join(', '))
})

if (failures.length > 0) {
  console.error('\n' + failures.length + ' check(s) failed')
  process.exit(1)
}
console.log('\nall checks passed')
