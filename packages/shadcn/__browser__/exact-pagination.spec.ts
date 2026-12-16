import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, openPage } from '@culmjs/ui-base'
import { ALL, fails, figures, line, pinned, withCss } from './pins.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// pagination.html: 1 Previous, 1, 2 (active), 3, ellipsis, Next; 2 the numbers 1, 2 (active), 3
const COMPOSITIONS: { name: string; look: string }[] = [
  { name: 'default look', look: 'default' },
  { name: 'numbers look', look: 'numbers' },
]
const nth = (n: number) => `main > div > :nth-child(${n})`
// A number is `li > a` on both pages. Previous and Next are an `a` in shadcn and, here, the `li` that holds the icon, the word and a transparent link: the gate focuses what the selector matches, so the list names
// both (the second only where the `a` has no svg child, which is Culm's cover). The first match in document order is the one shot: shadcn's `a`, Culm's `li`; the focused element (the `a`) matches the first.
const link = (c: number, li: number) => `${nth(c)} li:nth-child(${li}) > a`
const step = (c: number, li: number) => `${link(c, li)}, ${nth(c)} li:nth-child(${li}):has(> a):not(:has(> a > svg))`

let reference: string
let page: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('pagination.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
  page = culmPage()
})

/** The two compositions of pagination.html in the same column: padding 24, gap 16. */
export function culmPage(): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  root.children = COMPOSITIONS.map((c, i) => {
    const r = insertBlock(registry, 'shadcn.pagination', c.look, `p${i + 1}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    return r.root as Node
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

for (const [i, c] of COMPOSITIONS.entries()) {
  test(`shadcn.pagination ${c.name} matches shadcn at rest in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: page, selector: nth(i + 1), states: ['rest'] })
    assert.equal(cells.length, 6) // 3 widths x 2 schemes
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
  })
}

// Hover and focus-visible go to one link each: Previous, the ghost 2 numbers, the active (outline) one and Next, and the first number of the numbers look.
// The dark hover of a ghost link is the gap dark-after-state (SOURCE.md, Gaps): shadcn's `dark:hover:bg-accent/50` over the light value, and no change here; the outline link's is `dark:hover:bg-input/50`. Pinned both ways: these
// cells are over the gate and nothing else is. At 390 px Previous and Next are the 40 px icon only, so their figure is smaller.
const DARK_HOVER = (c: { scheme: string; state: string }) => c.scheme === 'dark' && c.state === 'hover'
const ITEMS: { c: number; li: number; name: string; select: string; over: number[] }[] = [
  { c: 1, li: 1, name: 'Previous', select: step(1, 1), over: [3411, 3411, 1392] },
  { c: 1, li: 2, name: 'number 1 (ghost)', select: link(1, 2), over: [1233, 1233, 1233] },
  { c: 1, li: 3, name: 'number 2 (active, outline)', select: link(1, 3), over: [1217, 1217, 1218] },
  { c: 1, li: 6, name: 'Next', select: step(1, 6), over: [2549, 2549, 1392] },
  { c: 2, li: 1, name: 'number 1 of the numbers look', select: link(2, 1), over: [1233, 1233, 1233] },
]
for (const it of ITEMS)
  test(`shadcn.pagination ${COMPOSITIONS[it.c - 1].name}, ${it.name} matches shadcn on hover and focus-visible in every cell but the dark hover`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference: withCss(reference), culm: withCss(page), selector: it.select, states: ['hover', 'focus-visible'] })
    assert.equal(cells.length, 12)
    t.diagnostic(line(cells))
    pinned(cells, DARK_HOVER)
    figures(cells, it.over, DARK_HOVER)
  })

// shadcn's link has `outline-none`; Culm's <a> draws the browser's own focus outline over the ring (a node has no outline decl), so the focus-visible cells with the outline kept are over the gate. Measured
// for each item, the same in light and dark: pinned both ways.
const OUTLINE: { name: string; select: string; over: number[] }[] = [
  { name: 'Previous', select: step(1, 1), over: [854, 852, 854, 852, 488, 486] },
  { name: 'Next', select: step(1, 6), over: [698, 696, 698, 696, 488, 486] },
  { name: 'number 1 (ghost)', select: link(1, 2), over: [464, 462, 464, 462, 464, 462] },
  { name: 'number 2 (active, outline)', select: link(1, 3), over: [462, 462, 462, 462, 462, 462] },
]
for (const it of OUTLINE)
  test(`shadcn.pagination ${it.name}, focus-visible with the browser outline kept: the measured gap outline-none`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: page, selector: it.select, states: ['focus-visible'] })
    t.diagnostic(line(cells))
    pinned(cells, ALL)
    figures(cells, it.over)
  })

// `hidden sm:block` hides the word from below 640 px; core's width layers are phone (600 px) and tablet (1024 px): the word is hidden to 600 px and shown above, so 601 to 639 px shows it 61 px early
// (Previous is 101 px wide in Culm, 40 px in shadcn at 620). The gate shoots at 1280, 834 and 390 px only: the width is what the browser lays out.
test('Previous is the 40 px icon below 640 px in shadcn and below 601 px here: between them Culm shows the word (gap pagination-sm-breakpoint)', { timeout: 60_000 }, async () => {
  const read = async (html: string, w: number) => {
    const p = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, w, 900)
    try {
      return await p.eval<number>(`(() => { const e = document.querySelector(${JSON.stringify(step(1, 1))}); return Math.round(e.getBoundingClientRect().width) })()`)
    } finally {
      await p.close()
    }
  }
  for (const [w, shadcn, here] of [[390, 40, 40], [600, 40, 40], [601, 40, 101], [620, 40, 101], [639, 40, 101], [640, 101, 101], [834, 101, 101]] as const) {
    assert.equal(await read(reference, w), shadcn, `shadcn ${w}`)
    assert.equal(await read(page, w), here, `Culm ${w}`)
  }
})

// the word's phone layer and the row's padding are what the rest cells at 390 and 1280 px measure
test('a pagination whose Previous keeps its word on a phone is over the gate (sensitivity)', async () => {
  const wrong = page.replaceAll('display:none;display:none', 'display:inline;display:inline')
  assert.notEqual(wrong, page)
  const cells = await gate({ reference, culm: wrong, selector: nth(1), states: ['rest'] })
  assert.ok(cells.filter((c) => c.width === 390).every((c) => c.over > 10), line(cells))
})

test.todo('gap dark-after-state: a ghost link of the pagination (Previous, Next, a number) in dark shows no hover change (dark:hover:bg-accent/50) and the active outline link none (dark:hover:bg-input/50 over dark:bg-input/30): 1,217 to 3,411 px over at 1280 and 834 px, 1,218 to 1,392 at 390 px, light exact; a per-scheme palette fill would need two more slots and the palette is at the cap of 32')
test.todo('gap outline-none: a pagination link draws the browser\'s own focus outline over its ring (a node has no outline decl): 462 to 854 px over per item; the cells above are measured with the outline removed on both pages')
test.todo('gap pagination-sm-breakpoint: shadcn hides the words of Previous and Next below 640 px (hidden sm:block); core\'s layers end at 600 px (phone) and 1024 px (tablet), so 601 to 639 px shows them: Previous is 101 px wide at 620 px where shadcn\'s is 40 px; the gate\'s widths 1280, 834 and 390 px are exact')
// Probe, not a pinned test (SOURCE.md, pagination (not a gap)): Previous and Next built as a `shadcn.button` ghost with `icon` and `label` (padding 8 and 12, gap 4) measured 72 to 84 px over at rest at 1280 and 834 px, 1,465 and 2,065 at 390 px, 4,176 to 5,472 on hover.
test.todo('gap has-[>svg]: Previous and Next are a 16 px chevron beside a 14 px word with px-3 in shadcn; a button\'s icon is 1em (14 px beside a 14 px word) with its own margin, and a button\'s label cannot be hidden by layer (hidden sm:block), so as a button they are 72 to 84 px over at rest at 1280 and 834 px and 1,465 to 2,065 at 390 px (a probe, not pinned). They are drawn as a row with a transparent link over it, which is exact; the link is not the shadcn button (R6)')
test.todo('gap pagination-aria-current: shadcn marks the active link aria-current="page"; a button has no `current` prop (core writes aria-current on a link to the open page of a repeated item only), so the active outline link draws the same pixels and no aria-current')
