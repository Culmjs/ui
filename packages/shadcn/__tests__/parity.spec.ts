// The parity map (parity/names.json): every name on shadcn's site, with what the kit draws of it.
// The map is made by scripts/parity/build-map.mjs. A change to it shows here as a diff someone must accept.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import ui from '../src/index.ts'

type Row = { shadcn: string; kind: string; section: string; page: string; order: number; heading: string | null; kitId: string; status: string; look: string | null; note: string }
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
    if (r.status !== 'have') assert.ok(r.note.trim(), `${who(r)} is ${r.status} and has no note`)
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
    const b = blocks.get(r.kitId)
    assert.ok(b, `${who(r)} is have, but the plug-in registers no block "${r.kitId}"`)
    if (r.look) assert.ok(b.looks.some((l) => l.id === r.look), `${who(r)} is have with look "${r.look}", but ${r.kitId} has only ${b.looks.map((l) => l.id).join(', ')}`)
  }
})

test('parity: every registered block is some row\'s kitId, or is in KIT_ONLY with its reason', () => {
  const used = new Set(names.rows.map((r) => r.kitId))
  for (const id of blocks.keys()) {
    assert.ok(used.has(id) || id in KIT_ONLY, `the plug-in registers ${id}, but no row names it and KIT_ONLY gives no reason`)
    assert.ok(!(used.has(id) && id in KIT_ONLY), `${id} is in KIT_ONLY but a row names it: remove it from KIT_ONLY`)
  }
  for (const id of Object.keys(KIT_ONLY)) assert.ok(blocks.has(id), `KIT_ONLY lists ${id}, which the plug-in no longer registers`)
})

test('parity: a row that names a registered block is at least partial', () => {
  for (const r of names.rows) if (blocks.has(r.kitId)) assert.notEqual(r.status, 'missing', `${who(r)} names the block ${r.kitId}, which exists, so it is not missing`)
})

// Pinned: when the map changes, change these numbers on purpose.
const BY_STATUS = { have: 67, partial: 290, missing: 541, 'not-applicable': 11 }
const BY_KIND = { preview: 652, component: 67, 'ai-element': 21, block: 36, chart: 70, theme: 24, style: 8, font: 26, 'icon-library': 5 }
const BY_KIND_STATUS: Record<string, Record<string, number>> = {
  preview: { have: 56, partial: 262, missing: 333, 'not-applicable': 1 },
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
