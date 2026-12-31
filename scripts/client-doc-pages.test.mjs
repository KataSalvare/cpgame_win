import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const client = 'src/prototypes/game-companion-client'

test('按页拆分保留原文、路由和交接校验范围', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'client-pages-'))
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }))
  const output = '.pm/client-docs'
  const read = file => fs.readFileSync(path.join(tmp, file), 'utf8')
  const run = (...args) => execFileSync(process.execPath, args, { cwd: tmp, encoding: 'utf8', stdio: 'pipe' })
  const generate = (...args) => run('scripts/client-doc-pages.mjs', ...args)
  const check = () => run('scripts/check-doc-handoff.mjs', client, '--json')
  for (const file of ['scripts/client-doc-pages.mjs', 'scripts/client-doc-sections.json', 'scripts/check-doc-handoff.mjs',
    'tools/config/pages.ts', client + '/prd.md', client + '/spec.md']) {
    fs.mkdirSync(path.dirname(path.join(tmp, file)), { recursive: true })
    fs.copyFileSync(path.join(root, file), path.join(tmp, file))
  }
  const before = check()
  generate('我的订单', '/game-companion-order-detail', 'orders')
  assert.deepEqual(fs.readdirSync(path.join(tmp, output)).sort(), ['index.md', 'orders'])
  assert.match(read(output + '/orders/prd.md'), /AC-22-01/)
  assert.match(read(output + '/orders/spec.md'), /### 服务记录表格/)
  assert.doesNotMatch(read(output + '/orders/spec.md'), /### 2.8 消息/)
  assert.throws(() => generate('../orders'), /找不到分组/)
  generate()
  assert.equal(check(), before)
  const pages = fs.readdirSync(path.join(tmp, output)).filter(name => name !== 'index.md')
  for (const kind of ['prd.md', 'spec.md']) {
    const source = read(client + '/' + kind)
    assert.equal(source, fs.readFileSync(path.join(root, client, kind), 'utf8'))
    const lines = new Set(pages.flatMap(page => read(output + '/' + page + '/' + kind).split('\n')))
    for (const line of source.split('\n')) if (line.trim()) assert.ok(lines.has(line), line.slice(0, 64))
    const panel = read(output + '/quick-panel/' + kind)
    const notices = read(output + '/announcements/' + kind)
    assert.match(panel, /FR-59.*AC-10-06/)
    assert.match(notices, /FR-59.*AC-11-01/)
    assert.doesNotMatch(panel, /AC-11-01/)
    assert.doesNotMatch(notices, /AC-10-06/)
  }
  for (const [, route, page] of read(output + '/index.md').matchAll(/\| \/(game-companion-[\w-]+) \| [\w-]+ \| ([\w-]+) \|/g)) {
    assert.ok(pages.includes(page), route)
    assert.ok(fs.existsSync(path.join(root, 'src/docs/page-prds', route + '.md')), route)
  }
  fs.appendFileSync(path.join(tmp, client, 'spec.md'), '\n### 新页面\n')
  assert.throws(() => generate(), /分配新章节/)
})
