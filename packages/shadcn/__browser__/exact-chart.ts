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
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!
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

const fails = (cells: Cell[], gap?: (c: Cell) => number | undefined) => cells.filter((c) => c.over > (gap?.(c) ?? MAX_OVER)).map((c) => `${c.width}px ${c.scheme}: ${c.over} px over`)

export function chartSuite(name: string, block: string, lookId: string, opts: { pause?: number; pins?: Record<number, number> } = {}) {
  let reference: string
  before(async () => {
    const page = readFileSync(new URL(`${name}.html`, REF), 'utf8')
    reference = page // already a built page
    void buildReference
  })
  test(`${block} ${lookId} matches shadcn's ${name} in every cell`, { timeout: 240_000 }, async () => {
    const cells = await gate({ reference, culm: chartPage(block, lookId), selector: 'main > div > :nth-child(1)', states: ['rest'], ...(opts.pause !== undefined ? { pause: opts.pause } : {}) })
    assert.equal(cells.length, 6)
    if (process.env.CULM_PINS) for (const c of cells) console.log(`PIN ${name} ${c.scheme} ${c.width} ${c.over}`)
    assert.deepEqual(fails(cells, (c) => opts.pins?.[c.width]), [])
  })
}
