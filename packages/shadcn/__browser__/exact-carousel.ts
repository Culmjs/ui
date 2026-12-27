import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { buildReference, gate, MAX_OVER, type Cell } from '@culmjs/ui-base'

// The exact spec of the carousel in a style, against packages/base/gate/reference/shadcn[-<style>]/carousel.html: the six cells of the page (the docs' demo at slides 1, 2 and 5, size, spacing, orientation).
// Each cell is the carousel in its px-12 (py-12 vertical) wrapper, so the shot holds the buttons, which sit outside its box. Slide 2 and 5 are the same page with the carousel's state already at that position (the attribute core's states runtime reads): the slide itself is the motion spec's (carousel-motion.spec.ts).
const REF = (style: StyleName) => new URL(`../../base/gate/reference/${style === 'new-york' ? 'shadcn' : `shadcn-${style}`}/`, import.meta.url)
const nth = (n: number) => `main > div > :nth-child(${n})`

type Cellspec = { name: string; look: string; at: number; vertical?: boolean; wide?: boolean }
export const CELLS: Cellspec[] = [
  { name: 'demo, slide 1', look: 'default', at: 1 },
  { name: 'demo, slide 2 (Previous is on)', look: 'default', at: 2 },
  { name: 'demo, slide 5 (Next is faded)', look: 'default', at: 5 },
  { name: 'size', look: 'size', at: 1, wide: true },
  { name: 'spacing', look: 'spacing', at: 1, wide: true },
  { name: 'orientation (vertical)', look: 'vertical', at: 1, vertical: true, wide: true },
]

const fails = (cells: Cell[], pin: (c: Cell) => number | undefined = () => undefined) =>
  cells.flatMap((c) => {
    const p = pin(c)
    const limit = p === undefined ? MAX_OVER : Math.max(MAX_OVER, p + 10)
    if (process.env.CULM_PINS && (c.over > MAX_OVER || p !== undefined)) console.log(`PIN ${c.state} ${c.scheme} ${c.width} ${c.over} pinned=${p ?? ''}`)
    return c.over > limit ? [`${c.width}px ${c.scheme} ${c.state}: ${c.over} px over${p === undefined ? '' : ` (pinned ${p}, limit ${limit})`}`] : []
  })

/** `pins`: the pixels over of a cell (by its index in CELLS, the same at every width), measured when it was recorded: the outline buttons' circle (gap bg-clip-padding). */
export function carouselSuite(style: StyleName, opts: { pins?: Record<number, number>; todos?: string[] } = {}) {
  for (const t of opts.todos ?? []) test.todo(t)
  test.todo('gap carousel-responsive-basis: the size, spacing and orientation cells are asserted at 1280 px only; shadcn draws 2 slides at 834 px (md:basis-1/2) and 1 at 390, the kit 3 (the tablet and phone layers fall where md and lg do, but the stops and the end buttons depend on the number in view and a state\'s values are fixed)')
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  let reference: string
  before(async () => {
    reference = await buildReference(readFileSync(new URL('carousel.html', REF(style)), 'utf8'), readFileSync(new URL('theme.css', REF(style)), 'utf8'))
  })

  function culmPage(): string {
    const site = emptySite('Ada', look)
    const root = site.pages[0].root
    root.style = { base: { padding: 24, gap: 16 } }
    root.children = CELLS.map((c, i): Node => {
      const r = insertBlock(registry, 'shadcn.carousel', c.look, `c${i + 1}`)
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      return { id: `w${i + 1}`, kind: 'column', name: 'Cell', slot: {}, style: { base: { padding: c.vertical ? [48, 0, 48, 0] : [0, 48, 0, 48] } }, children: [r.root] }
    })
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
    // the carousels that start at a later slide: the state attribute is the n-th `data-s-slide="s1"`
    let n = 0
    return compiled.html.replace(/(<[a-z]+ [^>]*?)data-s-slide="s1"/g, (m, head: string) => `${head}data-s-slide="s${CELLS[n++].at}"`)
  }

  for (const [i, c] of CELLS.entries())
    test(`${style} shadcn.carousel ${c.name} matches shadcn in every cell`, { timeout: 180_000 }, async () => {
      // the six cells stack to well over the 900 px viewport, so a page shows only the cell under test
      const only = `<style>main > div > :not(:nth-child(${i + 1})){display:none!important}</style></head>`
      const cells = await gate({ reference: reference.replace('</head>', only), culm: culmPage().replace('</head>', only), selector: nth(i + 1), states: ['rest'] })
      assert.equal(cells.length, 6) // 3 widths x 2 schemes
      // a `wide` cell is asserted at 1280 px only: at 834 and 390 the docs' md and lg basis classes change the slides in view and the kit draws the lg ones (gap carousel-responsive-basis, the todo above)
      assert.deepEqual(fails(c.wide ? cells.filter((cell) => cell.width === 1280) : cells, () => opts.pins?.[i]), [])
    })
  return { culmPage, registry, look }
}
