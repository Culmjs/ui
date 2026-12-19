import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate } from '@culmjs/ui-base'
import { fails, figures, line, pinned, withCss } from './pins.ts'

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

// The trigger is core's summary (beta10 Task 1.8): lucide's chevron-down in muted-foreground, 16 px, the trigger's py-4 and rounded-md, one-line questions only here (the two-line case is measured below).
// All three compositions are exact at every width, in light and dark: the text, the weights, the 16 px rows, the borders, the 53 px closed item and the open one with its answer, and the chevron (position, size, colour).
const TOTAL = [0, 0, 0]
for (const [c, name] of [[1, 'three closed items'], [2, 'single mode: the second item open'], [3, 'multiple mode: the first and third open']] as const)
  test(`shadcn.accordion ${name}: match shadcn at rest`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: page, selector: nth(c), states: ['rest'], click: CLICK })
    assert.equal(cells.length, 6)
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [], 'every cell is inside the gate')
    figures(cells, Array(6).fill(TOTAL[c - 1]))
  })

const it = (c: number, i: number) => `${nth(c)} > :nth-child(${i})`
const trigger = (c: number, i: number) => `${it(c, i)} :is(summary, button)`
// rest, hover, focus-visible in gate order (width, scheme, state): all exact, the focus ring included (3 px ring-ring/50 on the trigger, rounded-md, drawn by the summary's focus layer).
const CLOSED = Array(18).fill(0)
const OPEN = Array(18).fill(0)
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
    assert.deepEqual(fails(cells), [], 'every cell is inside the gate')
    figures(cells, expected)
  })

// shadcn underlines the trigger only while the pointer is on the trigger: the hover layer is the summary's, so the pointer on the answer of an open item underlines nothing. An answer long enough that the centre of the clip, where the gate puts the pointer, lies on it.
const LONG = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. '.repeat(5).trim()
test('shadcn.accordion: the pointer on the answer of an open item underlines nothing, as in shadcn', { timeout: 180_000 }, async (t) => {
  const long = culmPage((r) => {
    const s = applySetting(registry, r, 'answer2', LONG)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    return s.root as Node
  })
  const ref = reference.replaceAll('Yes, at any time, from your account page.', LONG)
  assert.notEqual(ref, reference)
  const cells = await gate({ reference: ref, culm: long, selector: it(2, 2), focus: trigger(2, 2), states: ['hover'], click: CLICK })
  t.diagnostic(line(cells))
  assert.deepEqual(fails(cells), [], 'every cell is inside the gate')
  figures(cells, Array(6).fill(0))
})

// A question that wraps (a 168-character one: one line at 1280 px, two at 834, four at 390; the figures are exact at 1280 px only). Core's summary is `align-items: center` (compile/stylesRules.ts:308) where shadcn's trigger is `items-start` with the chevron `translate-y-0.5`: the chevron sits at the
// vertical middle of the trigger, not by the first line (gap accordion-chevron-align), and the gap between text and chevron is .5em (7 px) where shadcn's is `gap-4` (16 px, gap accordion-trigger-gap).
const WORDS = 'What is included in the plan, and what does it cost when the team grows past ten people and adds a second region, a staging copy and an audit trail for every change?'
test('shadcn.accordion: a long question wraps; the chevron\'s height and the words\' wrap differ (gaps accordion-chevron-align, accordion-trigger-gap)', { timeout: 180_000 }, async (t) => {
  const long = culmPage((r, c) => {
    if (c !== 1) return r
    const s = applySetting(registry, r, 'question1', WORDS)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    return s.root as Node
  })
  const ref = reference.replace('What is included?', WORDS)
  assert.notEqual(ref, reference)
  const cells = await gate({ reference: ref, culm: long, selector: it(1, 1), states: ['rest'], click: CLICK })
  t.diagnostic(line(cells))
  pinned(cells, (c) => c.width === 834)
  figures(cells, TWO_LINES)
})
const TWO_LINES = [0, 0, 3337, 3303, 0, 0] // 390 px: 56 before core b7689593's wrapper div in the details (now 0, measured 2026-12-19)

test.todo('gap accordion-chevron-align: shadcn\'s trigger is `items-start` with the chevron `translate-y-0.5` (2 px down, at the middle of the first 20 px line); core lays a summary out with `align-items: center` (compile/stylesRules.ts:308, no setting), so a question of two or more lines puts the chevron at the vertical middle of the trigger: 10 px lower at 834 px for a question of two lines (36 px of height against 20), 30 px lower at 390 px for a question of four lines. One-line questions are exact at every width')
test.todo('gap accordion-trigger-gap: shadcn\'s trigger is `gap-4` (16 px) between the words and the chevron; core\'s summary has `gap: .5em` (7 px at 14 px, compile/stylesRules.ts:308, no setting). Only seen when the question is wide enough to wrap against the chevron: the text may take 9 px more of a row than shadcn\'s, so the lines break at other words (834 px: the same two lines, 3,337 px over, 3,303 dark; 390 px: 56 px, the chevron alone)')
test.todo('gap accordion-trigger-motion: the gate waits 400 ms, so three motion differences of the trigger are measured, not gated (fixed-time reads on a real Chrome). (a) shadcn\'s trigger is transition-all (150 ms, cubic-bezier(0.4,0,0.2,1)) so its ring fades in: 50 ms after Tab the shadow is 0 0 0 1.37px at alpha 0.23; the kit\'s ring is the whole 3 px at once because a summary takes no transition (style/decl.ts:226-233). (b) the chevron\'s curve: core writes no timing function for the turn (compile/stylesRules.ts:331), so it is CSS ease, shadcn\'s transition-transform duration-200 is cubic-bezier(0.4,0,0.2,1): 73.5 against 42.6 degrees at 50 ms, 144.4 against 139.6 at 100, 172.9 against 172.7 at 150, both 180 at 200. (c) under reduced motion shadcn\'s chevron still turns (no motion-reduce variant) and the kit\'s is at 180 degrees at once (core compile/styles.ts:1580, transition:none)')
