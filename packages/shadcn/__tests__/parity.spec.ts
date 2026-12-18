// The parity map (parity/names.json): every name on shadcn's site, with what the kit draws of it.
// The map is made by scripts/parity/build-map.mjs. A change to it shows here as a diff someone must accept.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import ui from '../src/index.ts'

type Row = { shadcn: string; kind: string; section: string; page: string; order: number; heading: string | null; kitId: string | null; status: string; look: string | null; settings: string | null; note: string; needs?: string[] }
const names: { source: string; counts: unknown; nav: { id: string; title: string; pages: { slug: string; title: string }[] }[]; rows: Row[] } = JSON.parse(readFileSync(join(import.meta.dirname, '../parity/names.json'), 'utf8'))
const REFERENCE = join(import.meta.dirname, '../../base/gate/reference/SOURCE.md')

const blocks = new Map((ui.blocks ?? []).map((b) => [b.id, b]))
const who = (r: Row) => `row ${r.kind} "${r.shadcn}" (${r.section}/${r.page}, order ${r.order})`
const STATUS = ['have', 'partial', 'missing', 'not-applicable']

// Registered blocks with no row of their own, each with its reason (from the map's kitOnly).
const KIT_ONLY: Record<string, string> = {
  'shadcn.field-layout': "the containers of shadcn's Field: not a page of their own",
  'shadcn.field-separator': 'FieldSeparator, an export of the `field` page',
  'shadcn.field-text': 'the text parts of a Field',
  'shadcn.form': 'new-york-v4/ui/form.tsx (react-hook-form wrapper): the docs have no `form` page',
  'shadcn.item-group': 'ItemGroup and ItemSeparator, exports of the `item` page',
}

test('parity: the map holds 909 rows', () => {
  assert.equal(names.rows.length, 909)
})

test('parity: every row has a status, and every row that is not `have` has a note', () => {
  for (const r of names.rows) {
    assert.ok(STATUS.includes(r.status), `${who(r)} has the status "${r.status}"; use ${STATUS.join(', ')}`)
    if (r.status !== 'have') assert.ok(((r.note as string | null) ?? '').trim(), `${who(r)} is ${r.status} and has no note`)
  }
})

test('parity: no two rows are the same cell', () => {
  const seen = new Map<string, Row>()
  for (const r of names.rows) {
    const key = [r.kind, r.section, r.page, r.shadcn, r.order].join('|')
    assert.ok(!seen.has(key), `${who(r)} repeats an earlier row: same kind, section, page, name and order`)
    seen.set(key, r)
  }
})

test('parity: a `have` row names a registered block and, when it names a look, a look that block has', () => {
  for (const r of names.rows.filter((x) => x.status === 'have')) {
    const b = blocks.get(r.kitId ?? '')
    assert.ok(b, `${who(r)} is have, but the plug-in registers no block "${r.kitId}"`)
    if (r.look) assert.ok(b.looks.some((l) => l.id === r.look), `${who(r)} is have with look "${r.look}", but ${r.kitId} has only ${b.looks.map((l) => l.id).join(', ')}`)
  }
})

test('parity: every registered block is some row\'s kitId, or is in KIT_ONLY with its reason', () => {
  const used = new Set(names.rows.map((r) => r.kitId))
  used.delete(null)
  for (const id of blocks.keys()) {
    assert.ok(used.has(id) || id in KIT_ONLY, `the plug-in registers ${id}, but no row names it and KIT_ONLY gives no reason`)
    assert.ok(!(used.has(id) && id in KIT_ONLY), `${id} is in KIT_ONLY but a row names it: remove it from KIT_ONLY`)
  }
  for (const id of Object.keys(KIT_ONLY)) assert.ok(blocks.has(id), `KIT_ONLY lists ${id}, which the plug-in no longer registers`)
})

test('parity: a row that names a registered block is at least partial', () => {
  for (const r of names.rows) if (r.kitId && blocks.has(r.kitId)) assert.notEqual(r.status, 'missing', `${who(r)} names the block ${r.kitId}, which exists, so it is not missing`)
})

// A row's kitId is the block that owns the row: its page's block, or null for an example that no component or AI Element page owns.
test('parity: a null kitId is only on an example of another docs page, and it lists the registered blocks it needs', () => {
  for (const r of names.rows) {
    if (r.kitId === null) {
      assert.equal(r.section, 'other-docs', `${who(r)} has no kitId, but only an example on another docs page may have none`)
      assert.equal(r.kind, 'preview', `${who(r)} has no kitId and is not an example`)
      assert.ok(Array.isArray(r.needs), `${who(r)} has no kitId and no needs list`)
      for (const id of r.needs!) assert.ok(blocks.has(id), `${who(r)} needs ${id}, which the plug-in does not register`)
    } else assert.ok(!('needs' in r), `${who(r)} has a kitId and also a needs list`)
  }
})

test('parity: an example on another docs page that has the name of a component or AI Element example is that row, status and all', () => {
  const owners = new Map<string, Row[]>()
  for (const r of names.rows) if (r.kind === 'preview' && r.section !== 'other-docs') owners.set(r.shadcn, [...(owners.get(r.shadcn) ?? []), r])
  const fields = ['kitId', 'status', 'look', 'settings', 'note'] as const
  for (const r of names.rows.filter((x) => x.section === 'other-docs')) {
    const own = owners.get(r.shadcn)
    if (!own) continue
    // a name on two component pages (button-group-demo): the row is one of them
    assert.ok(own.some((o) => fields.every((k) => r[k] === o[k])), `${who(r)} has the name of an example on ${own.map((o) => `${o.section}/${o.page}`).join(' and ')}, but is not a copy of any (kitId, status, look, settings, note)`)
  }
})

// The names themselves, not only how many: a name that is renamed, dropped, duplicated at another order or moved to another page changes this.
// To see what moved, regenerate (scripts/parity/README.md) and read `git diff packages/shadcn/parity/names.json`. Change the hash on purpose only.
const NAMES_SHA256 = '87b660ddb90d0a72a11fd29738c9a2c4ef1e7c46ff4d68b5e6eaaaa1ba323e82'
test('parity: the sorted names (kind, section, page, name, order, status) are pinned', () => {
  const lines = names.rows.map((r) => [r.kind, r.section, r.page, r.shadcn, r.order, r.status].join('|')).sort()
  const sha = createHash('sha256').update(lines.join('\n') + '\n').digest('hex')
  assert.equal(sha, NAMES_SHA256, `the names of parity/names.json changed (sha256 ${sha}). Read \`git diff packages/shadcn/parity/names.json\` to see which rows moved, and change NAMES_SHA256 only if that is meant.`)
})

// Pinned: when the map changes, change these numbers on purpose.
const BY_STATUS = { have: 68, partial: 298, missing: 532, 'not-applicable': 11 }
const BY_KIND = { preview: 652, component: 67, 'ai-element': 21, block: 36, chart: 70, theme: 24, style: 8, font: 26, 'icon-library': 5 }
const BY_KIND_STATUS: Record<string, Record<string, number>> = {
  preview: { have: 57, partial: 270, missing: 324, 'not-applicable': 1 },
  component: { have: 11, partial: 24, missing: 31, 'not-applicable': 1 },
  'ai-element': { missing: 21 },
  block: { missing: 27, 'not-applicable': 9 },
  chart: { missing: 70 },
  theme: { partial: 3, missing: 21 },
  style: { missing: 8 },
  font: { missing: 26 },
  'icon-library': { partial: 1, missing: 4 },
}

test('parity: the counts by status, by kind and by both are pinned', () => {
  const count = (key: (r: Row) => string) => names.rows.reduce<Record<string, number>>((m, r) => ((m[key(r)] = (m[key(r)] ?? 0) + 1), m), {})
  assert.deepEqual(count((r) => r.status), BY_STATUS)
  assert.deepEqual(count((r) => r.kind), BY_KIND)
  const both = count((r) => `${r.kind}/${r.status}`)
  assert.deepEqual(both, Object.fromEntries(Object.entries(BY_KIND_STATUS).flatMap(([k, m]) => Object.entries(m).map(([s, n]) => [`${k}/${s}`, n]))))
})

test('parity: `source` is the shadcn commit that SOURCE.md names', () => {
  const commit = /^Commit: `([0-9a-f]{40})`/m.exec(readFileSync(REFERENCE, 'utf8'))?.[1]
  assert.ok(commit, 'SOURCE.md names no commit')
  assert.equal(names.source, commit)
})

test('parity: every row has a place in nav (its section and page), and every page of nav has a row', () => {
  const pages = new Set(names.nav.flatMap((s) => s.pages.map((p) => `${s.id}/${p.slug}`)))
  for (const r of names.rows) assert.ok(pages.has(`${r.section}/${r.page}`), `${who(r)} is on a page that nav does not list`)
  const used = new Set(names.rows.map((r) => `${r.section}/${r.page}`))
  for (const p of pages) assert.ok(used.has(p), `nav lists ${p}, which no row is on`)
})
