import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, MAX_OVER } from '@culmjs/ui-base'
import { fails, line } from './pins.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// progress.html: children 1-3 are value 0, 33 and 100
const VALUES = [0, 33, 100]
const nth = (n: number) => `main > div > :nth-child(${n})`

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('progress.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

/** The three bars of progress.html in the same column: padding 24, gap 16, stretched to the column. */
function culmPage(which = 'default'): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  root.children = VALUES.map((v, i) => {
    const r = insertBlock(registry, 'shadcn.progress', which, `pg${i + 1}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    const s = applySetting(registry, r.root, 'value', v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    return s.root
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

// The default look grows on load (500 ms of wait, then 150 ms), and the gate shoots about 400 ms after the load: before the motion ends. `pause: 650` seeks every animation to its end on the Culm page (the reference has none), so the cells compare the final frame; the `still` look has no motion and is shot as it is.
const END = 650
for (const [i, v] of VALUES.entries()) {
  test(`shadcn.progress shadcn-neutral value ${v} matches shadcn in every cell at the end of its motion`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: culmPage(), selector: nth(i + 1), states: ['rest'], pause: END })
    assert.equal(cells.length, 6) // 3 widths x 2 schemes
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
    // the one partial pixel column at the fill's fractional edge (a width snaps, a transform does not), 8 px tall: the residue is pinned so a regression shows
    assert.ok(cells.every((c) => c.over === (v === 33 ? 8 : 0)), line(cells))
  })
}

// the still look is the same bar with no motion: every value, as shot
for (const [i, v] of VALUES.entries()) {
  test(`shadcn.progress still shadcn-neutral value ${v} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: culmPage('still'), selector: nth(i + 1), states: ['rest'] })
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
    assert.ok(cells.every((c) => c.over === (v === 33 ? 8 : 0)), line(cells))
  })
}

// a guard that the motion is really there: seeked to its first frame (pause 0) the fill shows 13/66 of its width, so the 66 and 100 bars are far over the gate. Not timing: the frame is chosen, not waited for.
test('shadcn.progress default at its first frame is over the gate: the fill starts at 13/66', { timeout: 180_000 }, async () => {
  const cells = await gate({ reference, culm: culmPage(), selector: nth(3), states: ['rest'], pause: 0 })
  assert.ok(cells.every((c) => c.over > MAX_OVER), line(cells))
})
