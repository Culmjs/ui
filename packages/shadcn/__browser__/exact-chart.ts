// The charts' exact specs: the kit's card against the card ui.shadcn.com draws (reference/shadcn/chart-<name>.html, captured from the live site), 1280/834/390, light and dark, at rest.
// The column is the card's: 448 px at most (the reference's `max-w-md`), the viewport less 48 px of page padding below that.
import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, MAX_OVER, type Cell } from '@culmjs/ui-base'

const registry = createRegistry()
registry.use(ui)
// the blue Look: the reference's chart colours are the site's blue ramp, which is the blue theme's chart-1..5 (the neutral Look's are greys: the owner has not chosen between them), so the exact specs run in it; chart-looks.spec.ts checks three Looks
const look = ui.looks!.find((l) => l.id === 'shadcn-blue')!
const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)

/** A page with one chart card in the reference's column. */
export function chartPage(block: string, lookId: string): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  const r = insertBlock(registry, block, lookId, 'c1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  r.root.style = { ...r.root.style, base: { ...r.root.style!.base, width: 'fill', maxWidth: { n: 448, unit: 'px' } } }
  root.children = [r.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

export type Pins = Partial<Record<'light' | 'dark', Record<number, number>>>
const fails = (cells: Cell[], pins?: Pins) => cells.filter((c) => c.over > (pins?.[c.scheme]?.[c.width] ?? MAX_OVER)).map((c) => `${c.width}px ${c.scheme}: ${c.over} px over (pin ${pins?.[c.scheme]?.[c.width] ?? MAX_OVER})`)

/** `pins`: the pixels over the gate's 2-level noise floor that are left at each width, light and dark apart, and what they are (name the cause beside the call). A pin is the measured count rounded up a little, never a round thousand. */
export function chartSuite(name: string, o: { pause?: number; pins?: Pins } = {}) {
  const block = `shadcn.${name}`
  let reference: string
  before(async () => {
    reference = readFileSync(new URL(`${name}.html`, REF), 'utf8') // already a built page
    void buildReference
  })
  test(`${block} matches shadcn's ${name} in every cell`, { timeout: 240_000 }, async () => {
    // every animation frozen 5 s in: past the 1.5 s of the longest, the end state (the reference page is the finished recharts svg)
    const cells = await gate({ reference, culm: chartPage(block, 'default'), selector: 'main > div > :nth-child(1)', states: ['rest'], pause: o.pause ?? 5000 })
    assert.equal(cells.length, 6)
    if (process.env.CULM_PINS) for (const c of cells) console.log(`PIN ${name} ${c.scheme} ${c.width} ${c.over}`)
    assert.deepEqual(fails(cells, o.pins), [])
  })
}
