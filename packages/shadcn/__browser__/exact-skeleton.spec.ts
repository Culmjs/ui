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
function culmPage(looks = COMPOSITIONS.map((c) => c.look)): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16, align: 'start' } }
  root.children = looks.map((l, i) => {
    const r = insertBlock(registry, 'shadcn.skeleton', l, `sk${i + 1}`)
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

// mid-cycle: the gate's pauseAnimations seeks Culm's css loop as well as shadcn's. Tailwind eases each half with cubic-bezier(0.4, 0, 0.6, 1) and core's pulse (`animate: 'pulse'`) uses the same curve (its `sine` ease), so they agree at every time: 125 and 375 ms are where linear halves (the motion runtime's) were furthest apart (0.058 of opacity at 231 ms).
for (const pause of [125, 250, 375, 500, 1000, 1500]) {
  test(`shadcn.skeleton ${pause} ms into the pulse matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const counts: string[] = []
    for (const [i, c] of COMPOSITIONS.entries()) {
      const cells = await gate({ reference, culm: culmPage(), selector: nth(i + 1), states: ['rest'], pause })
      counts.push(`${c.name}: ${cells.map((x) => `${x.width} ${x.scheme} ${x.over}`).join(', ')}`)
      assert.deepEqual(fails(cells), [], c.name)
    }
    t.diagnostic(counts.join(' | '))
  })
}

// the still look writes no motion (a surface takes it): the line at opacity 1 matches the reference's first frame, and is over the gate half a pulse on (the reference moved: the guard that the pause seeks shadcn's animation)
test('shadcn.skeleton still matches shadcn\'s line on the first frame in every cell, and is over the gate at 1000 ms', { timeout: 180_000 }, async (t) => {
  const first = await gate({ reference, culm: culmPage(['still']), selector: nth(1), states: ['rest'], pause: 0 })
  t.diagnostic(first.map((x) => `${x.width} ${x.scheme}: ${x.over}`).join(', '))
  assert.deepEqual(fails(first), [])
  const half = await gate({ reference, culm: culmPage(['still']), selector: nth(1), states: ['rest'], pause: 1000 })
  assert.ok(half.every((x) => x.over > MAX_OVER), `the mid-cycle frame equals the first frame: ${half.map((x) => x.over)}`)
})
