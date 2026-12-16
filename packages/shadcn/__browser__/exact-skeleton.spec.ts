import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, MAX_OVER, type Cell } from '@culmjs/ui-base'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// skeleton.html: children 1-3 are the line, the circle and the card
const COMPOSITIONS = [{ name: 'line', look: 'line' }, { name: 'circle', look: 'circle' }, { name: 'card', look: 'card' }]
const nth = (n: number) => `main > div > :nth-child(${n})`

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('skeleton.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

/** The three of skeleton.html in the same column: padding 24, gap 16, aligned to the start. */
function culmPage(): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16, align: 'start' } }
  root.children = COMPOSITIONS.map((c, i) => {
    const r = insertBlock(registry, 'shadcn.skeleton', c.look, `sk${i + 1}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    return r.root
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

const fails = (cells: Cell[]) => cells.filter((c) => c.over > MAX_OVER).map((c) => `${c.width}px ${c.scheme}: ${c.over} px over`)

// pause 0: both pages are frozen on the first frame of animate-pulse (opacity 1), so this is the shape, size and colour
for (const [i, c] of COMPOSITIONS.entries()) {
  test(`shadcn.skeleton ${c.name} matches shadcn on the first frame in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: culmPage(), selector: nth(i + 1), states: ['rest'], pause: 0 })
    assert.equal(cells.length, 6) // 3 widths x 2 schemes
    t.diagnostic(cells.map((x) => `${x.width} ${x.scheme}: ${x.over}`).join(', '))
    assert.deepEqual(fails(cells), [])
  })
}

// pause 1000: shadcn's pulse is at opacity 0.5, Culm's skeleton has no animation. The pulse is a gap, measured here so the first frame above is not the only evidence.
test('shadcn.skeleton at 1000 ms into the pulse: the measured gap (the reference is at opacity 0.5, Culm is not)', { timeout: 180_000 }, async (t) => {
  const counts: string[] = []
  for (const [i, c] of COMPOSITIONS.entries()) {
    const cells = await gate({ reference, culm: culmPage(), selector: nth(i + 1), states: ['rest'], pause: 1000 })
    counts.push(`${c.name}: ${cells.map((x) => `${x.width} ${x.scheme} ${x.over}`).join(', ')}`)
    // the seek moves the reference: if a cell were within the gate here, the pause would measure nothing
    assert.ok(cells.some((x) => x.over > MAX_OVER), `${c.name}: the mid-cycle frame equals the first frame`)
  }
  t.diagnostic(counts.join(' | '))
})

test.todo('gap animate-pulse: core loops a motion only in its script runtime (tier 2), with no CSS-only loop, and the kit stays script-free, so a Skeleton does not pulse (opacity 1 -> 0.5 -> 1 over 2 s); mid-cycle cells are over the gate (SOURCE.md Gaps)')
