// Task 0.6 survey (throwaway): what the examples hand-build, to choose the kit's v1 list.
// Run: node --import tsx scripts/ui-survey.ts [examplesDir]
// Reads each folder site through @culmjs/tools openProject (it parses the JSONC files and assembles
// site.json's header and footer with pages/*.json). Examples without site.json hold no Culm JSON tree.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { openProject } from '@culmjs/tools'
import { KINDS, compilePage } from '@culmjs/core'
import type { Node } from '@culmjs/core'

const dir = process.argv[2] ?? join(import.meta.dirname, '../../examples')
const examples = readdirSync(dir).filter((d) => statSync(join(dir, d)).isDirectory() && !d.startsWith('.')).sort()
const sites = examples.filter((d) => existsSync(join(dir, d, 'site.json')))

// shape = the kinds structure only: ids, names, text, props and style dropped
const shape = (n: Node): string => n.kind + (n.children?.length ? `(${n.children.map(shape).join(',')})` : '')
const size = (n: Node): number => 1 + (n.children ?? []).reduce((s, c) => s + size(c), 0)

type Tally = Map<string, { count: number; in: Set<string>; names: Map<string, number> }>
const bump = (t: Tally, key: string, site: string, name?: string) => {
  const e = t.get(key) ?? { count: 0, in: new Set(), names: new Map() }
  e.count++
  e.in.add(site)
  if (name) e.names.set(name, (e.names.get(name) ?? 0) + 1)
  t.set(key, e)
}
const freeWords: Tally = new Map()
const normNames: Tally = new Map()
const kinds: Tally = new Map()
const shapes: Tally = new Map()
const signals: Tally = new Map()
const words: Tally = new Map()
// component words looked for in node names (whole word, plural allowed)
const KW = ['form', 'filter', 'hero', 'card', 'nav', 'list', 'stat', 'toggle', 'cta', 'metric', 'code', 'progress', 'tag', 'tab',
  'table', 'badge', 'pill', 'banner', 'modal', 'switch', 'tier', 'price', 'step', 'notice', 'dialog', 'rule', 'accordion', 'faq',
  'quote', 'popover', 'kpi', 'pagination', 'divider', 'timeline', 'callout', 'newsletter', 'sheet', 'logo', 'dropdown', 'alert',
  'drawer', 'chip', 'testimonial', 'pricing', 'search', 'avatar', 'breadcrumb', 'tooltip', 'toast', 'skeleton', 'empty', 'header', 'footer']
let nodes = 0
let defaultNamed = 0
const STOP = new Set(['and', 'the', 'for', 'with', 'of', 'row', 'column', 'stack', 'text', 'grid', 'box', 'page', 'side', 'by'])
const failed: string[] = []
const pageCss: { at: string; bytes: number; limit?: number }[] = []

const signal = (n: Node, site: string) => {
  const p = (n.props ?? {}) as Record<string, unknown>
  const base = ((n.style as Record<string, Record<string, unknown>> | undefined)?.base ?? {}) as Record<string, unknown>
  if (n.kind === 'field') bump(signals, `field input=${p.input ?? 'text'}`, site)
  if (p.layer) bump(signals, `layer=${p.layer}`, site)
  if (p.command) bump(signals, `button command=${p.command}`, site)
  if (base.surface) bump(signals, `surface=${base.surface}`, site)
  if (base.shadow) bump(signals, 'node with shadow', site)
  if (base.border && base.radius && (n.kind === 'column' || n.kind === 'box')) bump(signals, 'bordered rounded container (card-like)', site)
  if (n.kind === 'text' && base.bg && base.radius) bump(signals, 'text with bg and radius (badge-like)', site)
  for (const d of n.state ?? []) bump(signals, Array.isArray(d.values) ? 'declared state with a value list (tab-like)' : `declared state ${d.values}`, site)
  for (const t of n.on ?? []) bump(signals, `trigger ${t.on} -> ${Object.keys(t.do ?? {}).join('+')}`, site)
  if (n.kind === 'button' && p.link) bump(signals, 'button with link', site)
  if (n.kind === 'button' && p.scheme) bump(signals, 'button scheme toggle', site)
}

const walk = (n: Node, site: string) => {
  nodes++
  bump(kinds, n.kind, site)
  // the loader gives an unnamed node its kind's label (Text, Stack, Side by side...): not an author's word
  const authored = n.name && n.name !== (KINDS as Record<string, { label: string }>)[n.kind]?.label ? n.name : undefined
  if (!authored) defaultNamed++
  if (authored) {
    for (const w of new Set(authored.toLowerCase().match(/[a-z]{3,}/g) ?? [])) if (!STOP.has(w)) bump(freeWords, w, site)
    for (const k of KW) if (new RegExp(`\\b${k}s?\\b`, 'i').test(authored)) bump(words, k, site)
    bump(normNames, authored.toLowerCase().replace(/[\d#.:·—–-]+/g, ' ').replace(/\s+/g, ' ').trim(), site)
  }
  signal(n, site)
  const s = size(n)
  if (s >= 2 && s <= 16) bump(shapes, shape(n), site, authored)
  for (const c of n.children ?? []) walk(c, site)
}

for (const site of sites) {
  const { loaded, registry, config } = await openProject(join(dir, site))
  if (!loaded.doc) { failed.push(site); continue }
  const d = loaded.doc
  for (const p of d.pages) {
    const c = compilePage(d, p.id, { registry })
    if (c.ok) pageCss.push({ at: `${site}/${p.id}`, bytes: Buffer.byteLength(c.css), limit: (config as { limits?: { css?: number } }).limits?.css })
    else failed.push(`${site}/${p.id} (compile)`)
  }
  for (const root of [d.header, d.footer, ...d.pages.map((p) => p.root)]) if (root) walk(root, site)
}

const top = (t: Tally, k: number) =>
  [...t].sort((a, b) => b[1].in.size - a[1].in.size || b[1].count - a[1].count).slice(0, k)
const topNames = (m: Map<string, number>) =>
  [...m].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([n, c]) => `${n} ×${c}`).join('; ')

console.log(`examples: ${examples.length} folders; ${sites.length} with site.json; ${examples.length - sites.length} without (no JSON tree): ${examples.filter((d) => !sites.includes(d)).join(', ')}`)
console.log(`could not load: ${failed.length ? failed.join(', ') : 'none'}; nodes walked: ${nodes}; with no name or only the kind's default label: ${defaultNamed}`)
const sorted = pageCss.map((p) => p.bytes).sort((a, b) => a - b)
console.log(`\n## page CSS of the example pages (compilePage css in UTF-8 bytes; the build may count more): ${sorted.length} pages; min ${sorted[0]}, median ${sorted[sorted.length >> 1]}, max ${sorted.at(-1)}; over 12,000: ${sorted.filter((b) => b > 12000).length}; over 14,000: ${sorted.filter((b) => b > 14000).length}; over 16,000: ${sorted.filter((b) => b > 16000).length}; pages whose culm.json raises limits.css: ${pageCss.filter((p) => p.limit).length}; sites that raise it: ${new Set(pageCss.filter((p) => p.limit).map((p) => p.at.split('/')[0])).size} of ${sites.length}`)
console.log('\n## kinds (examples using, count)')
for (const [k, e] of top(kinds, 30)) console.log(`${k}\t${e.in.size}\t${e.count}`)
console.log('\n## signals (examples using, count)')
for (const [k, e] of top(signals, 40)) console.log(`${k}\t${e.in.size}\t${e.count}`)
console.log('\n## authored names, normalised (lower case, digits and punctuation dropped), top 40 (examples using, count)')
for (const [k, e] of top(normNames, 40)) console.log(`${k}\t${e.in.size}\t${e.count}`)
console.log('\n## component words in node names (examples using, count)')
for (const [k, e] of top(words, KW.length)) console.log(`${k}\t${e.in.size}\t${e.count}`)
console.log('\n## every word of 3+ letters in authored names, top 60 (examples using, nodes)')
for (const [k, e] of top(freeWords, 60)) console.log(`${k}\t${e.in.size}\t${e.count}`)
console.log('\n## shapes of 2-16 nodes, top 30 by examples using (examples, count, shape, commonest authored names)')
console.log('(a node and its parent are both counted, so nested shapes count twice)')
for (const [k, e] of top(shapes, 30)) console.log(`${e.in.size}\t${e.count}\t${k}\t${topNames(e.names)}`)

// CRUDE: the 9 examples without site.json build trees in JavaScript; count kind literals in their .mjs/.js files.
const crude: Tally = new Map()
const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? (['node_modules', 'screenshots', 'dist', '.git'].includes(e.name) ? [] : files(join(d, e.name)))
    : /\.m?js$/.test(e.name) ? [join(d, e.name)] : [])
for (const ex of examples.filter((d) => !sites.includes(d)))
  for (const f of files(join(dir, ex)))
    for (const m of readFileSync(f, 'utf8').matchAll(/["']?kind["']?\s*:\s*["']([a-z-]+)["']/g))
      if (m[1] in KINDS) bump(crude, m[1], ex)
console.log('\n## CRUDE: kind literals in the .mjs/.js of the examples without site.json (examples using, literals)')
for (const [k, e] of top(crude, 30)) console.log(`${k}\t${e.in.size}\t${e.count}`)
