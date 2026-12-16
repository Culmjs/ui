import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, openPage } from '@culmjs/ui-base'
import { ALL, fails, figures, line, pinned, withCss } from './pins.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// pagination.html: 1 Previous, 1, 2 (active), 3, ellipsis, Next; 2 the numbers 1, 2 (active), 3
// rest: the over-count of each nav at rest, in gate order; the default look's is Previous's and Next's chevron, 2 px each at 1280 and 834 px
const COMPOSITIONS: { name: string; look: string; rest: number[] }[] = [
  { name: 'default look', look: 'default', rest: [4, 4, 4, 4, 0, 0] },
  { name: 'numbers look', look: 'numbers', rest: [0, 0, 0, 0, 0, 0] },
]
const nth = (n: number) => `main > div > :nth-child(${n})`
// Every link is `li > a` on both pages. Previous and Next are two buttons per item here (the word's, from 601 px, and the icon's, on a phone: one is display none), so a gate that focuses and shoots one `a` is given a copy of the page
// with the hidden one removed (visibleOnly, which also drops the page's script policy so the removal runs); the rest cells shoot the whole nav, both buttons in place.
const link = (c: number, li: number) => `${nth(c)} li:nth-child(${li}) > a`
const visibleOnly = (html: string) => html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '').replace('</body>', '<script>document.querySelectorAll("a").forEach((a) => { if (getComputedStyle(a).display === "none") a.remove() })</script></body>')

let reference: string
let page: string
let reference1: string
let page1: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('pagination.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
  page = culmPage()
  reference1 = withCss(visibleOnly(reference))
  page1 = withCss(visibleOnly(page))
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
    figures(cells, c.rest)
  })
}

// Rest, hover and focus-visible go to one link each: Previous, the ghost 2 numbers, the active (outline) one and Next, and the first number of the numbers look.
// The dark hover of a ghost link is the gap dark-after-state (SOURCE.md, Gaps): shadcn's `dark:hover:bg-accent/50` over the light value, and no change here; the outline link's is `dark:hover:bg-input/50`. Previous and Next also
// have the light hover of the chevron (gap pagination-chevron-hover): a shape has no hover layer, so the chevron keeps `foreground` where the word turns `accent-foreground`; the 390 px button has an icon, which turns. Pinned both ways:
// these cells are over the gate and nothing else is. Cells in gate order (width, scheme, state): the figures are the cells the gap picks.
const DARK_HOVER = (c: { width: number; scheme: string; state: string }) => c.scheme === 'dark' && c.state === 'hover'
const CHEVRON = (c: { width: number; scheme: string; state: string }) => DARK_HOVER(c) || (c.scheme === 'light' && c.state === 'hover' && c.width !== 390)
// rest: the cells outside the gap, 2 px over on the chevron buttons at 1280 and 834 px (rest and focus-visible) and exact elsewhere
const PN_REST = [2, 2, 2, 2, 2, 2, 2, 2, 0, 0, 0, 0, 0]
const NONE_OVER = Array(15).fill(0)
const ITEMS: { c: number; li: number; name: string; gap: typeof DARK_HOVER; over: number[]; rest: number[] }[] = [
  { c: 1, li: 1, name: 'Previous', gap: CHEVRON, over: [28, 3412, 28, 3412, 1392], rest: PN_REST },
  { c: 1, li: 2, name: 'number 1 (ghost)', gap: DARK_HOVER, over: [1233, 1233, 1233], rest: NONE_OVER },
  { c: 1, li: 3, name: 'number 2 (active, outline)', gap: DARK_HOVER, over: [1217, 1217, 1218], rest: NONE_OVER },
  { c: 1, li: 6, name: 'Next', gap: CHEVRON, over: [28, 2550, 28, 2550, 1392], rest: PN_REST },
  { c: 2, li: 1, name: 'number 1 of the numbers look', gap: DARK_HOVER, over: [1233, 1233, 1233], rest: NONE_OVER },
]
for (const it of ITEMS)
  test(`shadcn.pagination ${COMPOSITIONS[it.c - 1].name}, ${it.name} matches shadcn at rest, on hover and on focus-visible in every cell but its gap`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference: reference1, culm: page1, selector: link(it.c, it.li), states: ['rest', 'hover', 'focus-visible'] })
    assert.equal(cells.length, 18)
    t.diagnostic(line(cells))
    pinned(cells, it.gap)
    figures(cells, it.over, it.gap)
    figures(cells, it.rest, (c) => !it.gap(c))
  })

// shadcn's link has `outline-none`; Culm's <a> draws the browser's own focus outline over the ring (a node has no outline decl), so the focus-visible cells with the outline kept are over the gate. Measured
// for each item, the same in light and dark: pinned both ways.
const OUTLINE: { name: string; select: string; over: number[] }[] = [
  { name: 'Previous', select: link(1, 1), over: [856, 854, 856, 854, 488, 486] },
  { name: 'Next', select: link(1, 6), over: [700, 698, 700, 698, 488, 486] },
  { name: 'number 1 (ghost)', select: link(1, 2), over: [464, 462, 464, 462, 464, 462] },
  { name: 'number 2 (active, outline)', select: link(1, 3), over: [462, 462, 462, 462, 462, 462] },
]
for (const it of OUTLINE)
  test(`shadcn.pagination ${it.name}, focus-visible with the browser outline kept: the measured gap outline-none`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference: visibleOnly(reference), culm: visibleOnly(page), selector: it.select, states: ['focus-visible'] })
    t.diagnostic(line(cells))
    pinned(cells, ALL)
    figures(cells, it.over)
  })

// `hidden sm:block` hides the word from below 640 px; core's width layers are phone (600 px) and tablet (1024 px): the word is hidden to 600 px and shown above, so 601 to 639 px shows it 39 px early
// (Previous is 101 px wide here, 40 px in shadcn at 620; Next 75 and 40). The gate shoots at 1280, 834 and 390 px only: the width is what the browser lays out.
test('Previous and Next are the 40 px icon below 640 px in shadcn and below 601 px here: between them Culm shows the word (gap pagination-sm-breakpoint)', { timeout: 60_000 }, async () => {
  const read = async (html: string, w: number, li: number) => {
    const p = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, w, 900)
    try {
      return await p.eval<number>(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(link(1, li))})].find((a) => getComputedStyle(a).display !== 'none'); return Math.round(e.getBoundingClientRect().width) })()`)
    } finally {
      await p.close()
    }
  }
  for (const [li, wide] of [[1, 101], [6, 75]] as const)
    for (const [w, shadcn, here] of [[390, 40, 40], [600, 40, 40], [601, 40, wide], [620, 40, wide], [639, 40, wide], [640, wide, wide], [834, wide, wide]] as const) {
      assert.equal(await read(reference, w, li), shadcn, `shadcn ${li} ${w}`)
      assert.equal(await read(page, w, li), here, `Culm ${li} ${w}`)
    }
})

// the phone layer of the two buttons is what the rest cells at 390 px measure: with both shown they are over the gate
test('a pagination whose Previous and Next keep their word button on a phone is over the gate (sensitivity)', async () => {
  const wrong = page.replaceAll('{display:none;position:relative;isolation:isolate;display:none}', '{display:inline-flex;position:relative;isolation:isolate;display:inline-flex}')
  assert.notEqual(wrong, page)
  const cells = await gate({ reference, culm: wrong, selector: nth(1), states: ['rest'] })
  assert.ok(cells.filter((c) => c.width === 390).every((c) => c.over > 10), line(cells))
})

// A shape is placed from the start edge of its button (`inset-inline-start`), so Next's chevron, which follows its word in shadcn, is placed for the word "Next" and stays 46.7 px from the start with another word: gap pagination-next-anchor.
// Measured with the word "Next page" on both pages (shadcn's chevron follows it): pinned both ways at 1280 and 834 px, exact at 390 px (the icon button).
test('Next with another word is over the gate at rest: the chevron stays where "Next" ends (gap pagination-next-anchor)', { timeout: 120_000 }, async (t) => {
  const site = emptySite('Ada', look)
  site.pages[0].root.style = { base: { padding: 24, gap: 16 } }
  const r = insertBlock(registry, 'shadcn.pagination', 'default', 'p1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  const set = applySetting(registry, r.root as Node, 'next', 'Next page')
  assert.ok(set.ok, set.ok ? '' : JSON.stringify(set.problems))
  site.pages[0].root.children = [set.root as Node]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  const longer = reference.replace('>Next<', '>Next page<')
  assert.notEqual(longer, reference)
  const cells = await gate({ reference: longer, culm: compiled.html, selector: nth(1), states: ['rest'] })
  t.diagnostic(line(cells))
  pinned(cells, (c) => c.width !== 390)
  figures(cells, [NEXT_PAGE_OVER, NEXT_PAGE_OVER, NEXT_PAGE_OVER, NEXT_PAGE_OVER], (c) => c.width !== 390)
})
const NEXT_PAGE_OVER = 54

test.todo('gap dark-after-state: a ghost link of the pagination (Previous, Next, a number) in dark shows no hover change (dark:hover:bg-accent/50) and the active outline link none (dark:hover:bg-input/50 over dark:bg-input/30): 1,217 to 3,412 px over at 1280 and 834 px (Next 2,550), 1,218 to 1,392 at 390 px, light exact for the numbers; a per-scheme palette fill would need two more slots and the palette is at the cap of 32')
test.todo('gap outline-none: a pagination link draws the browser\'s own focus outline over its ring (a node has no outline decl): 462 to 856 px over per item; the cells above are measured with the outline removed on both pages')
test.todo('gap pagination-sm-breakpoint: shadcn hides the words of Previous and Next below 640 px (hidden sm:block); core\'s layers end at 600 px (phone) and 1024 px (tablet), so 601 to 639 px shows them: Previous is 101 px wide and Next 75 px at 620 px where shadcn\'s are 40 px; the gate\'s widths 1280, 834 and 390 px are exact')
test.todo('gap pagination-chevron-hover: the chevron of Previous and Next is a shape behind the word (a button\'s icon is 1em, 14 px beside a 14 px word, where shadcn draws 16 px); a shape has no hover layer and no currentColor paint, so on a light hover the word turns accent-foreground and the chevron keeps foreground: 28 px over at 1280 and 834 px (the 390 px icon button, which turns with its button, is exact)')
test.todo('gap pagination-next-anchor: a shape is placed from the start edge of its button (inset-inline-start, core compile/styles.ts:566-570), so Next\'s chevron, which follows its word, is placed for the word "Next" (46.7 px): with the word "Next page" it is 54 px over at rest at 1280 and 834 px; Previous\'s chevron sits at the start edge and is exact for any word')
test.todo('gap pagination-aria-current: shadcn marks the active link aria-current="page"; a button has no `current` prop (core writes aria-current on a link to the open page of a repeated item only), so the active outline link draws the same pixels and no aria-current')
