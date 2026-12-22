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
// marker.html: children 1-4 are the default, the default with an icon, the separator and the border variants; 5 is the default as an <a href> (asChild)
const COMPOSITIONS = [
  { name: 'default', look: 'default', labels: { label: 'Today' } },
  { name: 'default with an icon', look: 'with-icon', labels: { label: 'Today at 9:41' } },
  { name: 'separator', look: 'separator', labels: { label: 'New messages' } },
  { name: 'border', look: 'border', labels: { label: 'Yesterday' } },
  { name: 'link form', look: 'link', labels: { linkLabel: 'Jump to latest' } },
]
const nth = (n: number) => `main > div > :nth-child(${n})`
// the <a> itself: in the reference it is the child, in Culm it sits in the block's wrapper
const anchor = (n: number) => `main > div > a:nth-child(${n}), main > div > :nth-child(${n}) > a`

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('marker.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

/** The five of marker.html in the same column: padding 24, gap 16, stretched to the column. */
function culmPage(): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  root.children = COMPOSITIONS.map((c, i) => {
    const r = insertBlock(registry, 'shadcn.marker', c.look, `m${i + 1}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let node = r.root
    for (const [key, value] of Object.entries(c.labels)) {
      const s = applySetting(registry, node, key, value)
      assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
      node = s.root
    }
    return node
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

const fails = (cells: Cell[]) => cells.filter((c) => c.over > MAX_OVER).map((c) => `${c.width}px ${c.scheme} ${c.state}: ${c.over} px over`)

for (const [i, c] of COMPOSITIONS.entries()) {
  const linked = c.look === 'link'
  test(`shadcn.marker ${c.name} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const states = linked ? (['rest', 'hover'] as const) : (['rest'] as const)
    const cells = await gate({ reference, culm: culmPage(), selector: linked ? anchor(i + 1) : nth(i + 1), states: [...states] })
    assert.equal(cells.length, 6 * states.length) // 3 widths x 2 schemes
    t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
    assert.deepEqual(fails(cells), [])
  })
}

test.todo('gap tap-floor: the marker as an <a> is 20 px tall, under the 24 px floor of a tap-target allow, so culm check reports it (SOURCE.md Gaps)')

// The marker as an <a> has no focus classes and no outline-none: shadcn draws the UA outline in ring/50 (base rule `* { outline-ring/50 }`), Culm draws the browser default colour (SOURCE.md, Gaps: marker-focus-outline).
// An outline-removed comparison would be 0 and prove nothing (nothing else changes on focus), so only the as-rendered cells are measured; the link is full width, so the count follows the width.
test('shadcn.marker as a link, focus-visible as rendered: the measured gap marker-focus-outline', { timeout: 180_000 }, async (t) => {
  const cells = await gate({ reference, culm: culmPage(), selector: anchor(5), states: ['focus-visible'] })
  t.diagnostic(cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', '))
  assert.ok(cells.every((c) => c.over > MAX_OVER), 'a focus cell is within the gate as rendered')
})

test.todo("gap marker-focus-outline: shadcn's marker <a> keeps its focus outline in ring/50 (no outline-none); Culm's <a> draws the browser default colour and the focus layer writes no outline decl (the decl exists: gap outline-none, corrected). Pixels over, light/dark: 1280 px 5032/7556, 834 px 3248/4880, 390 px 1472/2216")
