import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, MAX_OVER, type Cell } from '@culmjs/ui-base'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// alert.html: children 1 and 2 have no icon, 3 and 4 an icon; 1 and 3 are the default variant, 2 and 4 destructive
const COMPOSITIONS = [
  { name: 'default without icon', look: 'default', variant: 'default' },
  { name: 'destructive without icon', look: 'default', variant: 'destructive' },
  { name: 'default with icon', look: 'with-icon', variant: 'default' },
  { name: 'destructive with icon', look: 'with-icon', variant: 'destructive' },
]
const nth = (n: number) => `main > div > :nth-child(${n})`

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('alert.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

/** The four alerts of alert.html in the same column: padding 24, gap 16, stretched to the column. */
function culmPage(): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  root.children = COMPOSITIONS.map((c, i) => {
    const r = insertBlock(registry, 'shadcn.alert', c.look, `a${i + 1}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    const s = applySetting(registry, r.root, 'variant', c.variant)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    return s.root
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

const fails = (cells: Cell[]) => cells.filter((c) => c.over > MAX_OVER).map((c) => `${c.width}px ${c.scheme} ${c.state}: ${c.over} px over`)

for (const [i, c] of COMPOSITIONS.entries()) {
  test(`shadcn.alert ${c.name} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: culmPage(), selector: nth(i + 1), states: ['rest'] })
    assert.equal(cells.length, 6) // 3 widths x 2 schemes
    t.diagnostic(cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', '))
    assert.deepEqual(fails(cells), [])
  })
}
