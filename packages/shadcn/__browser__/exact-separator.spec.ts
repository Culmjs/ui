import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, MAX_OVER, type Cell } from '@culmjs/ui-base'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// separator.html: child 1 is a horizontal separator; child 2 is a 20 px row of "Blog", a vertical separator and "Docs"
const HORIZONTAL = 'main > div > :nth-child(1)'
const VERTICAL = 'main > div > :nth-child(2) > :nth-child(2)'

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('separator.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

const separator = (orientation: string, id: string): Node => {
  const r = insertBlock(registry, 'shadcn.separator', 'default', id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  const s = applySetting(registry, r.root, 'orientation', orientation)
  assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
  return s.root
}
const word = (id: string, text: string): Node => ({ id, kind: 'text', name: 'Word', slot: {}, props: { level: 'span', runs: [{ text }] }, style: { base: { size: 14, lineHeight: 20 / 14 } } })

/** The two of separator.html: padding 24, gap 16, the column stretched; the row is h-5 with gap 16, centred. */
function culmPage(): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  root.children = [
    separator('horizontal', 'sp1'),
    { id: 'rw', kind: 'row', name: 'Row', slot: {}, style: { base: { height: { n: 20, unit: 'px' }, align: 'center', gap: 16 }, phone: { direction: 'row' } }, children: [word('w1', 'Blog'), separator('vertical', 'sp2'), word('w2', 'Docs')] },
  ]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

const fails = (cells: Cell[]) => cells.filter((x) => x.over > MAX_OVER).map((x) => `${x.width}px ${x.scheme} ${x.state}: ${x.over} px over`)

for (const [name, selector] of [['horizontal', HORIZONTAL], ['vertical', VERTICAL]] as const) {
  test(`shadcn.separator ${name} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: culmPage(), selector, states: ['rest'] })
    assert.equal(cells.length, 6) // 3 widths x 2 schemes
    t.diagnostic(cells.map((x) => `${x.width} ${x.scheme}: ${x.over}`).join(', '))
    assert.deepEqual(fails(cells), [])
  })
}
