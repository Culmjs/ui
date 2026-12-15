import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate } from '@culmjs/ui-base'
import { fails, line } from './pins.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// item-group.html: 1 a group of three items, 2 the same with an ItemSeparator between each two
const COMPOSITIONS = [
  { name: 'three items', look: 'default' },
  { name: 'three items with separators', look: 'separated' },
]
const nth = (n: number) => `main > div > :nth-child(${n})`

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('item-group.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

function culmPage(variant?: string): string {
  const site = emptySite('Ada', look)
  site.pages[0].root.style = { base: { padding: 24, gap: 16 } }
  site.pages[0].root.children = COMPOSITIONS.map((c, i) => {
    const r = insertBlock(registry, 'shadcn.item-group', c.look, `g${i + 1}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    if (!variant) return r.root
    const s = applySetting(registry, r.root, 'variant', variant)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    return s.root
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

for (const [i, c] of COMPOSITIONS.entries()) {
  test(`shadcn.item-group shadcn-neutral ${c.name} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: culmPage(), selector: nth(i + 1), states: ['rest'] })
    assert.equal(cells.length, 6)
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
  })
}

// the variant setting reaches all three items: with outline they gain borders, which the reference lacks
test('the variant setting is in the pixels: outline items are over the gate', { timeout: 180_000 }, async () => {
  const cells = await gate({ reference, culm: culmPage('outline'), selector: nth(1), states: ['rest'] })
  assert.ok(cells.every((c) => c.over > 10), line(cells))
})
