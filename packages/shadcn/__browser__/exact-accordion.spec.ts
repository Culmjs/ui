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
// On the Culm page "open" is a click on the summary. Every cell clicks all three open items, so the pages are the same height (a scrollbar changes the width the text wraps in).
const CLICK = [summary(2, 2), summary(3, 1), summary(3, 3)]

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
    return edit(s.root as Node, i + 1)
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

// The chevron of every trigger is the one thing a native <details> cannot draw (gap accordion-chevron): 28 px at every cell for each item, so a composition of three is 84, closed or open, in light and dark.
// Everything else of the three compositions is exact: the text, the weights, the 16 px rows, the border-b of the first two items and none on the last, the 53 px closed item and the open one with its answer.
for (const [c, name] of [[1, 'three closed items'], [2, 'single mode: the second item open'], [3, 'multiple mode: the first and third open']] as const)
  test(`shadcn.accordion ${name}: only the chevrons differ from shadcn at rest (gap accordion-chevron)`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: page, selector: nth(c), states: ['rest'], click: CLICK })
    assert.equal(cells.length, 6)
    t.diagnostic(line(cells))
    pinned(cells, ALL)
    figures(cells, Array(6).fill(84))
  })

const it = (c: number, i: number) => `${nth(c)} > :nth-child(${i})`
const trigger = (c: number, i: number) => `${it(c, i)} :is(summary, button)`
// rest, hover, focus-visible in gate order (width, scheme, state): rest and hover are the chevron (28 px). The focus ring of the trigger (`focus-visible:ring-[3px] ring-ring/50`, rounded-md, 1264 x 52 px at 1280 px) is not drawn
// (gap accordion-focus-ring): the figures are the ring itself, measured with the browser's own outline removed on both pages. Hover is exact apart from the chevron: the underline of the summary is the item's hover layer.
const STATES = [28, 28, 7780, 28, 28, 7775, 28, 28, 5104, 28, 28, 5099, 28, 28, 2440, 28, 28, 2435]
const ITEMS: [string, number, number][] = [
  ['closed item (all three closed)', 1, 1],
  ['open item (single mode)', 2, 2],
  ['closed item beside the open one (single mode)', 2, 1],
  ['open first item (multiple mode)', 3, 1],
  ['closed middle item (multiple mode)', 3, 2],
  ['open last item, no border (multiple mode)', 3, 3],
]
for (const [name, c, i] of ITEMS)
  test(`shadcn.accordion ${name}: rest, hover and focus-visible on the trigger`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference: withCss(reference), culm: withCss(page), selector: it(c, i), focus: trigger(c, i), states: ['rest', 'hover', 'focus-visible'], click: CLICK })
    assert.equal(cells.length, 18)
    t.diagnostic(line(cells))
    pinned(cells, ALL)
    figures(cells, STATES)
  })

// The browser's own focus outline is drawn on the summary (a node has no outline decl) over the ring shadcn draws: the first item with the outline kept, light then dark at each width. Pinned both ways, the same gap as the ring.
test('shadcn.accordion focus-visible with the browser outline kept: the measured gap accordion-focus-ring plus outline-none', { timeout: 180_000 }, async (t) => {
  const cells = await gate({ reference, culm: page, selector: it(1, 1), focus: trigger(1, 1), states: ['focus-visible'], click: CLICK })
  t.diagnostic(line(cells))
  pinned(cells, ALL)
  figures(cells, OUTLINE)
})
const OUTLINE = [12756, 15215, 8296, 9863, 3856, 4535]

// shadcn underlines the trigger only while the pointer is on the trigger; the hover layer is the item's, so the pointer anywhere on the item underlines the summary (gap accordion-hover-region). An item whose answer is long enough that the
// centre of the clip, where the gate puts the pointer, lies on the answer: shadcn draws no underline there, Culm underlines the summary (the 88 px over the chevron's 28).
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
  figures(cells, [116, 116, 116, 116, 116, 116])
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
  figures(cells, [265, 265, 265, 265, 265, 265])
})

// The second: the summary's own marker in place of shadcn's chevron. The marker is drawn in the summary's colour (foreground, not muted-foreground), at .5em, and `chevron` and `plus` are not lucide's ChevronDown: both are over by more than the 28 px of no chevron at all (82 and 66 to 67 px for the first item).
for (const [marker, over] of [['chevron', [82, 82, 82, 82, 82, 82]], ['plus', [67, 66, 67, 66, 67, 66]]] as const)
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
    for (const d of r.children!)
      d.children!.push({ id: `${d.id}s`, kind: 'shape', name: 'Chevron', slot: {}, placement: { mode: 'behind', x: 0, y: 18 }, props: { geometry: { type: 'path', d: 'M4 6 L8 10 L12 6', view: [16, 16] }, fill: { style: 'shadcn-foreground' } }, style: { base: { width: { n: 16, unit: 'px' }, height: { n: 16, unit: 'px' } } } })
    return r
  })
  const cells = await gate({ reference, culm: shaped, selector: it(1, 1), states: ['rest'], click: CLICK })
  t.diagnostic(line(cells))
  pinned(cells, ALL)
  figures(cells, Array(6).fill(28))
})

test.todo('gap accordion-chevron: shadcn\'s trigger ends in lucide\'s ChevronDown (size-4, translate-y-0.5, text-muted-foreground, rotated 180 degrees while open); a native <details> has no child for it: the summary holds a string (core compile/elementsForm.ts:375) and the browser draws nothing but the summary of a closed item, so a shape or icon child is not drawn (tested above); core\'s markers are a "+" and "-" in the brand colour (style/baseCss.ts:138-141) and a .5em border square in the summary\'s colour (compile/stylesRules.ts:286), 82 px and 66 to 67 px over at rest for the first item against 28 for none; 28 px over per item at every cell (84 for a composition of three), closed or open, light and dark, 1280, 834 and 390 px')
test.todo('gap accordion-focus-ring: shadcn\'s trigger takes focus-visible:ring-[3px] ring-ring/50 (rounded-md, 1264 x 52 px at 1280 px); core writes the style of a details to the <details> and the summary is not styled (compile/elementsForm.ts:357-376), a details lists the state layers `open` only (document/kinds.ts:735, compile/stylesRules.ts:87-95 OWN) and the browser focuses the summary, so no ring is drawn: 7,775 to 7,780 px over at 1280 px, 5,099 to 5,104 at 834 px, 2,435 to 2,440 at 390 px (measured with the browser\'s focus outline removed on both pages; with it kept 12,756 / 15,215, 8,296 / 9,863 and 3,856 / 4,535, light / dark)')
test.todo('gap accordion-hover-region: shadcn underlines the trigger while the pointer is on the trigger; the hover layer is the item\'s, so the pointer anywhere on the item (the answer, the padding) underlines the summary: with the pointer on the answer of an open item 116 px over, 88 of them the underline (the underline reaches the answer too unless it floats, tested above: 265)')
