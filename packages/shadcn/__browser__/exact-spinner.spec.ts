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
// spinner.html: child 1 is the spinner in the text colour, child 2 the same in muted-foreground
const COMPOSITIONS = [{ name: 'default', look: 'default' }, { name: 'muted', look: 'muted' }]
const nth = (n: number) => `main > div > :nth-child(${n})`

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('spinner.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

/** The two of spinner.html in the same column: padding 24, gap 16, aligned to the start. */
function culmPage(looks = COMPOSITIONS.map((c) => c.look)): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16, align: 'start' } }
  root.children = looks.map((l, i) => {
    const r = insertBlock(registry, 'shadcn.spinner', l, `sp${i + 1}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    return r.root
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

const fails = (cells: Cell[]) => cells.filter((c) => c.over > MAX_OVER).map((c) => `${c.width}px ${c.scheme}: ${c.over} px over`)

// pause 0: both pages are frozen on the first frame of animate-spin (0 degrees), so this is the glyph, its size and its colour
for (const [i, c] of COMPOSITIONS.entries()) {
  test(`shadcn.spinner ${c.name} matches shadcn on the first frame in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: culmPage(), selector: nth(i + 1), states: ['rest'], pause: 0 })
    assert.equal(cells.length, 6) // 3 widths x 2 schemes
    t.diagnostic(cells.map((x) => `${x.width} ${x.scheme}: ${x.over}`).join(', '))
    assert.deepEqual(fails(cells), [])
  })
}

// mid-cycle: core's motion runtime animates through the Web Animations API, so the gate's pauseAnimations seeks Culm's turn as well as shadcn's (a quarter, a half and three quarters of a turn)
for (const pause of [250, 500, 750]) {
  test(`shadcn.spinner ${pause} ms into the spin matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const counts: string[] = []
    for (const [i, c] of COMPOSITIONS.entries()) {
      const cells = await gate({ reference, culm: culmPage(), selector: nth(i + 1), states: ['rest'], pause })
      counts.push(`${c.name}: ${cells.map((x) => `${x.width} ${x.scheme} ${x.over}`).join(', ')}`)
      assert.deepEqual(fails(cells), [], c.name)
    }
    t.diagnostic(counts.join(' | '))
  })
}

// the still looks write no motion (a surface takes them): drawn at 0 degrees, they match the reference's first frame, and a quarter turn on they do not (the reference moved: the guard that the pause seeks shadcn's animation)
const STILL = ['still', 'still-muted']
for (const [i, c] of COMPOSITIONS.entries()) {
  test(`shadcn.spinner ${STILL[i]} matches shadcn's ${c.name} on the first frame in every cell, and is over the gate a quarter turn on`, { timeout: 180_000 }, async (t) => {
    const first = await gate({ reference, culm: culmPage(STILL), selector: nth(i + 1), states: ['rest'], pause: 0 })
    t.diagnostic(first.map((x) => `${x.width} ${x.scheme}: ${x.over}`).join(', '))
    assert.deepEqual(fails(first), [])
    const quarter = await gate({ reference, culm: culmPage(STILL), selector: nth(i + 1), states: ['rest'], pause: 250 })
    assert.ok(quarter.every((x) => x.over > MAX_OVER), `${STILL[i]}: the quarter-turn frame equals the first frame: ${quarter.map((x) => x.over)}`)
  })
}
