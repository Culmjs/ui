import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate } from '@culmjs/ui-base'
import { fails, line } from './pins.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// table.html: 1 a header and three rows; 2 the same with a caption and a footer; 3 the first with its second row selected
const COMPOSITIONS: { name: string; look: string; selected?: string }[] = [
  { name: 'header and three rows', look: 'simple' },
  { name: 'with a footer and a caption', look: 'full' },
  { name: 'with the second row selected', look: 'simple', selected: '2' },
]
const nth = (n: number) => `main > div > :nth-child(${n})`

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('table.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

function culmPage(): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16, align: 'start' } }
  root.children = COMPOSITIONS.map((c, i) => {
    const r = insertBlock(registry, 'shadcn.table', c.look, `tb${i + 1}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let n: Node = r.root
    if (c.selected) {
      const s = applySetting(registry, n, 'selected', c.selected)
      assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
      n = s.root
    }
    return n
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

let page: string
before(() => {
  page = culmPage()
})

for (const [i, c] of COMPOSITIONS.entries()) {
  test(`shadcn.table shadcn-neutral ${c.name} matches shadcn in every cell, the second row hovered`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: page, selector: nth(i + 1), states: ['rest', 'hover'] })
    assert.equal(cells.length, 12) // 3 widths x 2 schemes x 2 states
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
  })
}

// the hover layer is what is compared in the hover cells: take it off the second row (the first body row) and its hover cells are over the gate (the rest cells stay 0)
test('the row hover is in the pixels: without it the hover cells are over the gate', { timeout: 180_000 }, async () => {
  const site = emptySite('Ada', look)
  site.pages[0].root.style = { base: { padding: 24, gap: 16, align: 'start' } }
  const r = insertBlock(registry, 'shadcn.table', 'simple', 'tb1')
  assert.ok(r.ok)
  delete r.root.children![0].children![1].style!.hover
  site.pages[0].root.children = [r.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok)
  const cells = await gate({ reference, culm: compiled.html, selector: nth(1), states: ['rest', 'hover'] })
  assert.ok(cells.filter((c) => c.state === 'rest').every((c) => c.over === 0), line(cells))
  assert.ok(cells.filter((c) => c.state === 'hover').every((c) => c.over > 10), line(cells))
})

test.todo("gap table-row-expanded: every TableRow carries `has-aria-expanded:bg-muted/50` (a row that holds an open trigger takes the hover fill, as in the table-actions example); core's `has` is a compile-time match on a direct child's or sibling's kind, not a runtime descendant state, so a row never takes it. No cell of this page has a trigger in a row, so no pixel shows it")
