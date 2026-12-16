import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate } from '@culmjs/ui-base'
import { ALL, figures, line, pinned, withCss } from './pins.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!
const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)

let reference: string
let page: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('accordion.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
  page = culmPage()
})

// accordion.html: 1 three closed items; 2 the second item open (single mode); 3 the first and third open (multiple mode). The Culm accordions take a group each: the first two share nothing, the third has none (items open independently).
const GROUPS = ['g1', 'g2', '']
const nth = (n: number) => `main > div > :nth-child(${n})`
const summary = (c: number, i: number) => `${nth(c)} > details:nth-child(${i}) > summary`
// The second composition's open item is the `open` setting (2); the first and third of the multiple mode are a click on the summary (one setting opens one item). Every cell has the same three items open, so the pages are the same height (a scrollbar changes the width the text wraps in).
const CLICK = [summary(3, 1), summary(3, 3)]

/** The three compositions of accordion.html in the same column: padding 24, gap 16. `edit` changes each inserted accordion before it is placed. */
export function culmPage(edit: (root: Node, c: number) => Node = (r) => r): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  root.children = GROUPS.map((g, i) => {
    const r = insertBlock(registry, 'shadcn.accordion', 'faq', `a${i + 1}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    const s = applySetting(registry, r.root as Node, 'group', g)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    const o = applySetting(registry, s.root as Node, 'open', i === 1 ? '2' : 'none')
    assert.ok(o.ok, o.ok ? '' : JSON.stringify(o.problems))
    return edit(o.root as Node, i + 1)
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

// The chevron of every trigger is core's wedge (`marker: 'chevron'`, `markerMs: 200`), not lucide's glyph, and in the item's colour, not muted-foreground (gap accordion-chevron): 82 px at every cell for a closed item and 72 for an open one
// (the wedge turned over), so the three compositions are 246, 236 and 226 (against 28 per item, 84, with no chevron at all), in light and dark.
// Everything else of the three compositions is exact: the text, the weights, the 16 px rows, the border-b of the first two items and none on the last, the 53 px closed item and the open one with its answer.
const TOTAL = [246, 236, 226]
for (const [c, name] of [[1, 'three closed items'], [2, 'single mode: the second item open'], [3, 'multiple mode: the first and third open']] as const)
  test(`shadcn.accordion ${name}: only the chevrons differ from shadcn at rest (gap accordion-chevron)`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: page, selector: nth(c), states: ['rest'], click: CLICK })
    assert.equal(cells.length, 6)
    t.diagnostic(line(cells))
    pinned(cells, ALL)
    figures(cells, Array(6).fill(TOTAL[c - 1]))
  })

const it = (c: number, i: number) => `${nth(c)} > :nth-child(${i})`
const trigger = (c: number, i: number) => `${it(c, i)} :is(summary, button)`
// rest, hover, focus-visible in gate order (width, scheme, state): rest and hover are the chevron (82 px closed, 72 open). The focus ring of the trigger (`focus-visible:ring-[3px] ring-ring/50`, rounded-md, 1264 x 52 px at 1280 px) is not drawn
// (gap accordion-focus-ring): the focus figures are the ring plus the chevron's difference, measured with the browser's own outline removed on both pages. Hover is exact apart from the chevron: the underline of the summary is the item's hover layer.
const states = (chevron: number, ring: number[]) => ring.flatMap((r) => [chevron, chevron, r])
const CLOSED = states(82, [7834, 7829, 5158, 5153, 2494, 2489])
const OPEN = states(72, [7822, 7818, 5146, 5142, 2482, 2478])
const ITEMS: [string, number, number, number[]][] = [
  ['closed item (all three closed)', 1, 1, CLOSED],
  ['open item (single mode)', 2, 2, OPEN],
  ['closed item beside the open one (single mode)', 2, 1, CLOSED],
  ['open first item (multiple mode)', 3, 1, OPEN],
  ['closed middle item (multiple mode)', 3, 2, CLOSED],
  ['open last item, no border (multiple mode)', 3, 3, OPEN],
]
for (const [name, c, i, expected] of ITEMS)
  test(`shadcn.accordion ${name}: rest, hover and focus-visible on the trigger`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference: withCss(reference), culm: withCss(page), selector: it(c, i), focus: trigger(c, i), states: ['rest', 'hover', 'focus-visible'], click: CLICK })
    assert.equal(cells.length, 18)
    t.diagnostic(line(cells))
    pinned(cells, ALL)
    figures(cells, expected)
  })

// The browser's own focus outline is drawn on the summary (a node has no outline decl) over the ring shadcn draws: the first item with the outline kept, light then dark at each width. Pinned both ways, the same gap as the ring.
test('shadcn.accordion focus-visible with the browser outline kept: the measured gap accordion-focus-ring plus outline-none', { timeout: 180_000 }, async (t) => {
  const cells = await gate({ reference, culm: page, selector: it(1, 1), focus: trigger(1, 1), states: ['focus-visible'], click: CLICK })
  t.diagnostic(line(cells))
  pinned(cells, ALL)
  figures(cells, OUTLINE)
})
const OUTLINE = [12810, 15269, 8350, 9917, 3910, 4589]

// shadcn underlines the trigger only while the pointer is on the trigger; the hover layer is the item's, so the pointer anywhere on the item underlines the summary (gap accordion-hover-region). An item whose answer is long enough that the
// centre of the clip, where the gate puts the pointer, lies on the answer: shadcn draws no underline there, Culm underlines the summary (88 px of the 160: the rest is the open item's 72 px chevron).
const LONG = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. '.repeat(5).trim()
test('shadcn.accordion: the pointer on the answer of an open item underlines its summary, which shadcn does not (gap accordion-hover-region)', { timeout: 180_000 }, async (t) => {
  const long = culmPage((r) => {
    const s = applySetting(registry, r, 'answer2', LONG)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    return s.root as Node
  })
  const ref = reference.replaceAll('Yes, at any time, from your account page.', LONG)
  assert.notEqual(ref, reference)
  const cells = await gate({ reference: ref, culm: long, selector: it(2, 2), focus: trigger(2, 2), states: ['hover'], click: CLICK })
  t.diagnostic(line(cells))
  pinned(cells, ALL)
  figures(cells, Array(6).fill(160))
})

// Other designs of the same item, measured with the same cells. The first: the answer left in the flow (no float, no overflow on the item), so the hover layer's underline spreads to the answer when the pointer is on the open item.
test('other design: with the answer in the flow the hover underline reaches the answer of an open item (why the answer floats)', { timeout: 180_000 }, async (t) => {
  const flow = culmPage((r) => {
    for (const d of r.children!) {
      delete d.style!.base!.overflow
      delete d.children![0].style!.base!.float
    }
    return r
  })
  const cells = await gate({ reference: withCss(reference), culm: withCss(flow), selector: it(2, 2), focus: trigger(2, 2), states: ['hover'], click: CLICK })
  t.diagnostic(line(cells))
  pinned(cells, ALL)
  figures(cells, Array(6).fill(309))
})

// The second: the summary's other markers. The `chevron` is the design (above: 82 px for the first item). `plus` is the "+" in place of the chevron, 66 to 67 px; none draws no chevron at all, the 28 px that is the chevron's whole gap.
for (const [marker, over] of [['plus', [67, 66, 67, 66, 67, 66]], ['none', [28, 28, 28, 28, 28, 28]]] as const)
  test(`other design: marker ${marker} in place of the chevron`, { timeout: 180_000 }, async (t) => {
    const marked = culmPage((r) => {
      for (const d of r.children!) d.props!.marker = marker
      return r
    })
    const cells = await gate({ reference, culm: marked, selector: it(1, 1), states: ['rest'], click: CLICK })
    t.diagnostic(line(cells))
    pinned(cells, ALL)
    figures(cells, [...over])
  })

// The third: lucide's chevron as a `shape` child of the item, placed behind. A closed <details> shows nothing but its summary, so the shape is not drawn: the closed item's figure is the same 28 px as with no chevron at all. (A shape is also
// placed from the start edge only, `compile/styles.ts:566-570`, so it could not sit at the end of the row.)
test('other design: a chevron shape inside the item is not drawn while the item is closed', { timeout: 180_000 }, async (t) => {
  const shaped = culmPage((r) => {
    for (const d of r.children!) {
      d.props!.marker = 'none'
      d.children!.push({ id: `${d.id}s`, kind: 'shape', name: 'Chevron', slot: {}, placement: { mode: 'behind', x: 0, y: 18 }, props: { geometry: { type: 'path', d: 'M4 6 L8 10 L12 6', view: [16, 16] }, fill: { style: 'shadcn-foreground' } }, style: { base: { width: { n: 16, unit: 'px' }, height: { n: 16, unit: 'px' } } } })
    }
    return r
  })
  const cells = await gate({ reference, culm: shaped, selector: it(1, 1), states: ['rest'], click: CLICK })
  t.diagnostic(line(cells))
  pinned(cells, ALL)
  figures(cells, Array(6).fill(28))
})

test.todo('gap accordion-chevron: core\'s wedge, not lucide\'s glyph; currentColor, not muted-foreground. Each item sets marker chevron and markerMs 200: a .5em square with a 2px right and bottom border in the summary\'s colour (currentColor, foreground; shadcn\'s is muted-foreground), turned 45 degrees and to 225 while open over 200 ms (core compile/stylesRules.ts:274-286, markerMs read at compile/styles.ts:838-845), against lucide\'s 16 px ChevronDown (translate-y-0.5, rotated 180); 82 px over at every cell for a closed item and 72 for an open one (246, 236 and 226 for the three compositions, against 28 per item with no chevron), light and dark, 1280, 834 and 390 px. The summary holds a string (compile/elementsForm.ts:375) and a closed details draws nothing but its summary, so a shape or icon child is not drawn (tested above)')
test.todo('gap accordion-open-animation: shadcn\'s AccordionContent animates its height (animate-accordion-down and animate-accordion-up, 200 ms, from tw-animate-css and the accordion keyframes, which the reference theme does not define, so the gate cannot see them); a native details switches its content at once and core writes no transition for the content (the only ::details-content rules are the fold ones, compile/stylesRules.ts:288-289 and 305, which show it and do not animate it). The item\'s transition-all 150 ms moves the details\' own box, not the answer; the chevron is the only part of the open and close that moves (markerMs 200). Needs a details content with a height transition (interpolate-size and ::details-content), not in core beta.9')
test.todo('gap accordion-focus-ring: shadcn\'s trigger takes focus-visible:ring-[3px] ring-ring/50 (rounded-md, 1264 x 52 px at 1280 px); core writes the style of a details to the <details> and the summary is not styled (compile/elementsForm.ts:357-376), a details lists the state layers `open` only (document/kinds.ts:735, compile/stylesRules.ts:87-95 OWN) and the browser focuses the summary, so no ring is drawn: 7,834 closed and 7,822 open at 1280 px light (7,829 and 7,818 dark), 5,158 and 5,146 at 834 px (5,153 and 5,142), 2,494 and 2,482 at 390 px (2,489 and 2,478) (measured with the browser\'s focus outline removed on both pages). These figures are the ring plus the chevron\'s own difference (82 over per closed item and 72 per open one, gap accordion-chevron; the ring alone was 7,780 / 7,775, 5,104 / 5,099 and 2,440 / 2,435); with the browser\'s outline kept 12,810 / 15,269, 8,350 / 9,917 and 3,910 / 4,589, light / dark (12,756 / 15,215, 8,296 / 9,863 and 3,856 / 4,535 before the chevron)')
test.todo('gap accordion-hover-region: shadcn underlines the trigger while the pointer is on the trigger; the hover layer is the item\'s, so the pointer anywhere on the item (the answer, the padding) underlines the summary: with the pointer on the answer of an open item 160 px over, 88 of them the underline and 72 the open chevron (the underline reaches the answer too unless it floats, tested above: 309)')
test.todo('gap accordion-outline-clip: the summary\'s focus outline is clipped at the item\'s left and right edges by the item\'s overflow scroll-y, which contains the floated answer (the fix of gap accordion-hover-region, design B); the summary takes no style (compile/elementsForm.ts:375, a details lists the state layer `open` only, document/kinds.ts:735), overflow is visible, clip, scroll-x or scroll-y (style/decl.ts:904-912; clip cuts the outline too, visible is the 309 px design) and core writes display:flow-root only for a parent of a wrapping child (compile/styles.ts:561, 663, 682); the top and bottom are drawn (16 px padding). Included in the outline-kept figures above, not measured on its own')
