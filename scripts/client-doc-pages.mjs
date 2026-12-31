// Local reading copies only. Keep the originals intact for the editor and handoff checker.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const client = 'src/prototypes/game-companion-client'
const output = path.join(root, '.pm/client-docs')
const read = file => fs.readFileSync(path.join(root, file), 'utf8')
const sections = JSON.parse(read('scripts/client-doc-sections.json'))
const byId = new Map()
for (const [page, ids] of Object.entries(sections.requirements)) {
  for (const id of ids.split(' ')) {
    if (!byId.has(id)) byId.set(id, [])
    byId.get(id).push(page)
  }
}

function rowPages(line) {
  const cell = line.match(/^\|\s*\x60?((?:US|FR)-[^|]+)/)?.[1] ?? line.match(/^- \*\*(AC-\d+-\d+)\*\*/)?.[1]
  if (!cell) return null
  // Both requirements use FR-59, but their acceptance IDs are distinct.
  if (cell.includes('FR-59')) {
    if (line.includes('AC-10-06')) return ['quick-panel']
    if (line.includes('AC-11-01')) return ['announcements']
    throw new Error('FR-59 缺少区分快捷面板和公告的验收编号')
  }
  const ids = cell.replaceAll('`', '').replace(/FR-(\d+) 至 FR-(\d+)/g, (_, a, b) =>
    Array.from({ length: Number(b) - Number(a) + 1 }, (_, i) => 'FR-' + String(Number(a) + i).padStart(2, '0')).join(' '))
  return [...new Set(ids.match(/(?:FR|US|AC)-[\d-]+/g).flatMap(id => {
    if (!byId.has(id)) throw new Error('请在 client-doc-sections.json 分配新编号 ' + id)
    return byId.get(id)
  }))]
}

function split(kind) {
  const lines = read(client + '/' + kind + '.md').split(/\r?\n/)
  const pages = new Map()
  const anchors = Object.keys(sections[kind])
  const missing = new Set(anchors)
  let current = ['shared']
  let header = []
  for (const [i, line] of lines.entries()) {
    if (!line.trim()) continue
    const anchor = line.startsWith('#')
      ? line.split('（')[0].trim()
      : anchors.find(key => line.startsWith(key))
    if (anchor && !Object.hasOwn(sections[kind], anchor)) {
      throw new Error('请在 client-doc-sections.json 分配新章节 ' + anchor)
    }
    if (anchor) {
      missing.delete(anchor)
      current = sections[kind][anchor].split(' ')
    }
    if (line.startsWith('|') && /^\|\s*---/.test(lines[i + 1])) header = [i, i + 1]
    if (!line.startsWith('|')) header = []
    const targets = rowPages(line) ?? current
    for (const page of targets) {
      if (!/^[a-z][a-z0-9-]*$/.test(page)) throw new Error('无效分组 ' + page)
      if (!pages.has(page)) pages.set(page, new Set())
      const indices = pages.get(page)
      for (const h of header) indices.add(h)
      indices.add(i)
    }
  }
  if (missing.size) throw new Error(kind + ' 拆分定位失效，请更新 client-doc-sections.json\n' + [...missing].join('\n'))
  const docs = new Map()
  for (const [page, indices] of pages) {
    const body = ['<!-- 自动生成，请编辑 ' + client + '/' + kind + '.md -->']
    let last = -2
    for (const i of indices) {
      if (i !== last + 1 && !(lines[last]?.startsWith('|') && lines[i].startsWith('|') && !/^\|\s*---/.test(lines[i + 1]))) body.push('')
      body.push(lines[i])
      last = i
    }
    docs.set(page, body.join('\n') + '\n')
  }
  return docs
}

const prd = split('prd')
const spec = split('spec')
const topics = new Set([...prd.keys(), ...spec.keys()])
const aliases = {
  'quick-match-in-progress': 'quick-match', 'profile-onboarding-center': 'profile-onboarding',
  'profile-club-onboarding': 'profile-onboarding', 'club-support': 'messages',
  'bean-exchange': 'wallet', 'wallet-recharge': 'recharge', 'my-cards': 'club-cards',
  'order-detail': 'orders', 'receiving-order-detail': 'orders', 'workbench-apply-service': 'workbench-services',
  'club-announcements': 'announcements', 'club-reviews': 'club-detail',
}
function topicFor(view) {
  if (topics.has(view)) return view
  if (Object.hasOwn(aliases, view)) return aliases[view]
  if (view.startsWith('im-')) return 'messages'
  return [...topics].find(topic => view.startsWith(topic + '-'))
}

const routes = read('tools/config/pages.ts').match(/'game-companion-client':\s*\[([\s\S]*?)\n\s*\],/)[1]
const index = ['# 客户端文档分组', '', '| 页面 | 路由 | entryView | 分组 |', '|---|---|---|---|']
const lookup = new Map()
for (const [, route, label, view] of routes.matchAll(/path: '([^']+)', label: '([^']+)', entryView: '([^']+)'/g)) {
  const topic = topicFor(view)
  if (!topics.has(topic)) throw new Error('请补充分组 ' + view)
  for (const key of [route, label, view]) lookup.set(key, topic)
  index.push('| ' + [label, route, view, topic].join(' | ') + ' |')
}
if (!lookup.size || index.length - 4 !== routes.match(/\bpath:/g)?.length) throw new Error('未能解析所有客户端路由')
index.push('', '全部分组：' + [...topics].sort().join('、'), '')
const requested = process.argv.slice(2)
const selected = requested.length ? new Set(requested.map(key => lookup.get(key) ?? key)) : topics
for (const topic of selected) {
  if (!topics.has(topic)) throw new Error('找不到分组 ' + topic + '，可用分组：' + [...topics].join('、'))
}
for (const topic of selected) {
  const dir = path.join(output, topic)
  fs.mkdirSync(dir, { recursive: true })
  for (const [kind, docs] of [['prd', prd], ['spec', spec]]) {
    const body = docs.get(topic) ?? '<!-- 原文无单独条目，请核对页面 PRD、shared 与相关父页面。 -->\n'
    fs.writeFileSync(path.join(dir, kind + '.md'), body)
  }
  if (requested.length) console.log(path.relative(root, dir) + '/{prd,spec}.md')
}
fs.writeFileSync(path.join(output, 'index.md'), index.join('\n'))
console.log(selected.size + ' 个分组，索引见 .pm/client-docs/index.md')
