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
// kbd.html: child 1 is the key "K" (as wide as its minimum), 2 the key "Ctrl" (wider), 3 a KbdGroup of Ctrl, Shift and K
const COMPOSITIONS = [
  { name: 'single key', look: 'key', labels: { label: 'K' } },
  { name: 'single wide key', look: 'key', labels: { label: 'Ctrl' } },
  { name: 'KbdGroup of three keys', look: 'group', labels: { label: 'Ctrl', label2: 'Shift', label3: 'K' } },
]
const nth = (n: number) => `main > div > :nth-child(${n})`

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('kbd.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

/** The three of kbd.html in the same column: padding 24, gap 16, aligned to the start. */
function culmPage(): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16, align: 'start' } }
  root.children = COMPOSITIONS.map((c, i) => {
    const r = insertBlock(registry, 'shadcn.kbd', c.look, `k${i + 1}`)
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
  test(`shadcn.kbd ${c.name} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: culmPage(), selector: nth(i + 1), states: ['rest'] })
    assert.equal(cells.length, 6) // 3 widths x 2 schemes
    t.diagnostic(cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', '))
    assert.deepEqual(fails(cells), [])
  })
}
