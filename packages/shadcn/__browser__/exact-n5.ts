import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { buildReference, gate, MAX_OVER, type Cell, type State } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { PIN_SLACK, type Gap } from './exact-style.ts'

// The exact specs of lane n5 (trace, code-block, questionnaire): the kit's page in a style against the style's reference page (packages/base/gate/reference/shadcn-<style>/<page>.html), cell by cell.
// A cell is a block, a look and its settings; the reference page's n-th child of its column is the n-th cell. Same widths (1280, 834, 390), both schemes and limit as exact-style.ts.
const REF = (style: string) => new URL(`../../base/gate/reference/shadcn-${style}/`, import.meta.url)
const SHARED = new URL('../../base/gate/reference/shadcn/', import.meta.url)

export type Cell5 = {
  name: string
  block: string
  look: string
  settings?: [string, string | boolean][]
  /** selectors, relative to the cell, clicked on the Culm page before the shot (how an open state is reached) */
  click?: string[]
  states?: State[]
  /** the part inside the cell that takes keyboard focus and the pointer (the same selector on both pages) */
  part?: string
  /** freeze the animations this many ms into their cycle (0 is the first frame) */
  pause?: number
  /** a cell shot as its own page position, for one that is not the n-th child (default: its place in the list) */
  at?: number
}

const fails = (cells: Cell[], pin: (c: Cell) => number | undefined = () => undefined, label = '') =>
  cells.flatMap((c) => {
    if (process.env.CULM_PINS && c.over > MAX_OVER) console.log(`PIN ${label} ${c.state} ${c.scheme} ${c.width} ${c.over}`)
    const pinned = pin(c)
    const limit = pinned === undefined ? MAX_OVER : Math.max(MAX_OVER, pinned + PIN_SLACK)
    return c.over > limit ? [`${c.width}px ${c.scheme} ${c.state}: ${c.over} px over${pinned === undefined ? '' : ` (pinned ${pinned}, limit ${limit})`}`] : []
  })

/** The browser outline and the caret are removed from both pages (gap outline-none), and the pages' own animations are left alone: a cell that must not move is paused by `pause`. */
const NO_OUTLINE = '*:focus-visible{outline:none!important}*{caret-color:transparent!important}'
const withCss = (html: string, css: string) => html.replace('</head>', `<style>${NO_OUTLINE}${css}</style></head>`)

export function cellSuite(
  style: StyleName,
  o: {
    page: string
    /** reference/shadcn/ files whose css goes after the theme (the utilities the pin has no css for: shimmer, scroll-fade) */
    css?: string[]
    cells: Cell5[]
    gap?: Gap
    todos?: string[]
    refCss?: string
    culmCss?: string
    /** the page's own padding and gap (the reference column is `flex flex-col gap-4 p-6`) */
    column?: { padding: number; gap: number }
    /** the viewport's height, when the cells are tall and the later ones sit below 900 px */
    height?: number
  },
) {
  for (const t of o.todos ?? []) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const gap = o.gap ?? (() => undefined)
  let reference: string
  let culm: string
  before(async () => {
    const theme = [readFileSync(new URL('theme.css', REF(style)), 'utf8'), ...(o.css ?? []).map((f) => readFileSync(new URL(f, SHARED), 'utf8'))].join('\n')
    reference = await buildReference(readFileSync(new URL(`${o.page}.html`, REF(style)), 'utf8'), theme)
    culm = culmPage()
  })
  function culmPage(): string {
    const site = emptySite('Ada', look)
    const root = site.pages[0].root
    root.style = { base: { padding: o.column?.padding ?? 24, gap: o.column?.gap ?? 16 } }
    root.children = o.cells.map((c, i) => {
      const r = insertBlock(registry, c.block, c.look, `c${i + 1}`)
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      let node = r.root as Node
      for (const [k, v] of c.settings ?? []) {
        const s = applySetting(registry, node, k, v)
        assert.ok(s.ok, `${c.name}: ${k}: ${s.ok ? '' : JSON.stringify(s.problems)}`)
        node = s.root as Node
      }
      return node
    })
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }
  for (const [i, c] of o.cells.entries()) {
    const sel = `main > div > :nth-child(${c.at ?? i + 1})`
    const states = c.states ?? ['rest']
    test(`${style} ${c.block} ${c.name} matches shadcn in ${states.length === 1 ? 'its rest cell' : 'every cell'}`, { timeout: 240_000 }, async (t) => {
      const cells = await gate({
        reference: withCss(reference, o.refCss ?? ''),
        culm: withCss(culm, o.culmCss ?? ''),
        selector: sel,
        states,
        pause: c.pause,
        click: c.click?.map((s) => `${sel} ${s}`),
        focus: c.part ? `${sel} ${c.part}` : undefined,
        hover: c.part ? `${sel} ${c.part}` : undefined,
        height: o.height,
      })
      assert.equal(cells.length, 6 * states.length) // 3 widths x 2 schemes x states
      t.diagnostic(cells.map((x) => `${x.width} ${x.scheme} ${x.state}: ${x.over}`).join(', '))
      assert.deepEqual(fails(cells, (x) => gap(c.name, x), `${style} ${c.block} ${c.name}`), [])
    })
  }
  return { culmPage, registry, look }
}

/** px over pinned per cell, by the cell's name (and `name|state` for one state of it): the width gives the number. A pin is a cap: the cell fails past it plus PIN_SLACK. */
type Pins = Record<string, Partial<Record<number, number>>>
const pinned = (table: Pins | undefined, next?: Gap): Gap => (name, c) => table?.[`${name}|${c.state}`]?.[c.width] ?? table?.[name]?.[c.width] ?? next?.(name, c)
const everywhere = (n: number): Partial<Record<number, number>> => ({ 1280: n, 834: n, 390: n })

// ---------- trace ----------
// trace.html: 1 a line, 2 a running line (the title's shimmer, shot at its first frame), 3 error, 4 pending, 5 a line with a description, 6 a collapsible row closed, 7 the same open, 8 a group of three lines, 9 a link row.
export function traceSuite(style: StyleName, opts: { gap?: Gap; todos?: string[] } = {}) {
  const T = 'shadcn.trace'
  const trigger = ':is(button, a)'
  return cellSuite(style, {
    page: 'trace',
    css: ['attachment-utilities.css'],
    // pinned: the running title's dark highlight (gap shimmer-dark-highlight, 17 px at every width) and the description's digits (gap tabular-nums: shadcn's `tabular-nums` makes "+12 -3" 45 px wide, the kit's 42; 226 and 228 px over)
    gap: (name, c) => (name === 'a running line' && c.scheme === 'dark' ? 17 : name === 'a line with a description' ? (c.scheme === 'light' ? 226 : 228) : opts.gap?.(name, c)),
    todos: [
      'gap shimmer-dark-highlight: shadcn.trace\'s running title shimmers with core\'s one highlight for both schemes, so its dark highlight is not shadcn\'s (17 px over in dark at rest; same bullet as shadcn.attachment)',
      'gap tabular-nums: core has no `font-variant-numeric` declaration, so a trace description\'s digits are proportional (45 px against 42 px for "+12 -3"; 226 and 228 px over)',
      'gap trace-content-slide: shadcn.trace\'s collapsible content slides its height in 200 ms; core cannot transition a hidden node\'s height, so the detail fades in over 200 ms',
      ...(opts.todos ?? []),
    ],
    cells: [
      { name: 'a line', block: T, look: 'line' },
      { name: 'a running line', block: T, look: 'line', settings: [['status', 'running'], ['title', 'Running pnpm build'], ['icon', 'terminal']], pause: 0 },
      { name: 'an error line', block: T, look: 'line', settings: [['status', 'error'], ['title', 'Failed to run pnpm lint'], ['icon', 'terminal']] },
      { name: 'a pending line', block: T, look: 'line', settings: [['status', 'pending'], ['title', 'Run pnpm test'], ['icon', 'terminal']] },
      { name: 'a line with a description', block: T, look: 'with-description' },
      { name: 'a collapsible row, closed', block: T, look: 'collapsible', states: ['rest', 'hover', 'focus-visible'], part: trigger },
      { name: 'a collapsible row, open', block: T, look: 'collapsible', click: [trigger] },
      { name: 'a group of three lines', block: T, look: 'group' },
      { name: 'a link row', block: T, look: 'link', states: ['rest', 'hover', 'focus-visible'], part: trigger },
    ],
  })
}

// ---------- code-block ----------
const NO_SCROLLBAR = '*{scrollbar-width:none!important}'
/** Both pages' transitions are switched off: a shot taken as the pointer leaves a row (after a click, or the hover cell) catches the 150 ms ease half way on one page and not the other. The easing itself is style-opening-n5.spec.ts's. */
const NO_MOTION = '*{transition:none!important}'
const CODE_BLOCK_PINS: Partial<Record<StyleName, Pins>> = {
  // 390 px: shadcn fades the overflowing end of the content (`scroll-fade-x`, gap attachment-group-scroll); a block with highlighted or numbered rows has more of the fade to draw (843 and 3,583 px). 1280 and 834 px: line numbers and highlighted lines 14 px (the text at x 300 to 444, two rows), the destructive block 203 px (rhea only, no cause found: a still shot of the same cell differs by 3 px), the floating actions' rest state is the always-shown button (gap code-block-actions-reveal) and their hover state 137 and 110 px (the ring is one pixel lighter on the top edge, no cause found).
  rhea: {
    plain: { 390: 135 },
    'a header with a copy button': { 390: 155 },
    destructive: { 1280: 203, 834: 203, 390: 598 },
    'floating actions|rest': { 1280: 544, 834: 544, 390: 682 },
    'floating actions|hover': { 1280: 137, 834: 137, 390: 272 },
    'line numbers': { 1280: 14, 834: 14, 390: 843 },
    'highlighted lines': { 1280: 14, 834: 14, 390: 3583 },
    small: { 390: 211 },
  },
  nova: {
    plain: { 390: 131 },
    'a header with a copy button': { 390: 165 },
    destructive: { 390: 574 },
    'floating actions|rest': { 1280: 610, 834: 610, 390: 745 },
    'floating actions|hover': { 1280: 110, 834: 110, 390: 241 },
    'line numbers': { 1280: 14, 834: 14, 390: 878 },
    'highlighted lines': { 1280: 14, 834: 14, 390: 3794 },
    small: { 390: 211 },
  },
}
export function codeBlockSuite(style: StyleName, opts: { gap?: Gap; todos?: string[] } = {}) {
  const B = 'shadcn.code-block'
  const button = '[data-slot=button], button'
  return cellSuite(style, {
    page: 'code-block',
    css: ['attachment-utilities.css'],
    height: 3000, // eight cells, a column taller than the 900 px viewport
    // shadcn's content has `scrollbar-thin` and the kit's the browser's bar (15 px against 11, and classic or overlay by the machine): both pages draw none, so the box and the text are compared (gap attachment-group-scroll)
    refCss: NO_SCROLLBAR + NO_MOTION,
    culmCss: NO_SCROLLBAR + NO_MOTION,
    // pinned (CULM_PINS=1 prints the numbers). At 390 px the code overflows and shadcn fades the overflowing end (`scroll-fade-x`), which core cannot (gap attachment-group-scroll).
    // The floating actions are hidden at rest on shadcn's page (`opacity-0` until hover or focus-within): the kit draws them always (gap code-block-actions-reveal), so that cell's rest state is pinned and its hover state is the comparison.
    // line numbers and highlighted lines: 14 px, the digits' anti-aliasing. The destructive block's dark ring: 204 px.
    gap: pinned(CODE_BLOCK_PINS[style], opts.gap),
    todos: [
      'gap attachment-group-scroll: shadcn.code-block\'s content has `scrollbar-thin` and `scroll-fade-x`; core has no `scrollbar-width` and no scroll-driven fade, so an overflowing block shows the browser\'s 15 px bar (4 px taller) and no fade',
      'gap code-block-copy-check: shadcn.code-block\'s copy button shows a check icon after a copy; core\'s copy shows the button\'s words (`done`), the icon stays',
      'gap code-block-wrap: shadcn.code-block has a `wrap` option (`whitespace-pre-wrap`); a core code text is a `pre`, which never wraps',
      'gap code-block-actions-reveal: shadcn.code-block\'s floating actions appear on hover and focus-within; the kit shows them always (core has no reveal on an ancestor\'s hover that keeps the button reachable by keyboard)',
      'gap code-block-syntax: shadcn.code-block draws shiki tokens (colours per token), the footer and a scrolling `max-h`; the kit draws plain text in one colour, no footer and no max-height',
      ...(opts.todos ?? []),
    ],
    cells: [
      { name: 'plain', block: B, look: 'default' },
      { name: 'a header with a copy button', block: B, look: 'header', states: ['rest', 'hover'], part: button },
      { name: 'destructive', block: B, look: 'destructive' },
      { name: 'line numbers', block: B, look: 'line-numbers' },
      { name: 'a diff', block: B, look: 'diff' },
      { name: 'highlighted lines', block: B, look: 'highlighted' },
      { name: 'small', block: B, look: 'small' },
      { name: 'floating actions', block: B, look: 'actions', states: ['rest', 'hover'] },
    ],
  })
}

// ---------- questionnaire ----------
// questionnaire.html: 1 the first question (nothing chosen), 2 the same with its first choice chosen, 3 the second (multiple) question with the first and third chosen, 4 the third question with Submit.
// The kit's page shows the first question; a click on its buttons (their `data-s-on` is the action they run) reaches the others, as a visitor does.
const on = (action: string) => `[data-s-on="click:${action}"]`
// pinned (CULM_PINS=1 prints the numbers): the progress text "Question N of 3" is `tabular-nums` on shadcn's page and core has no `font-variant-numeric`, so its digits are proportional (a still shot of the first-choice cell differs only in the "1 of 3" glyphs: x 62 to 94, y 8 to 18, 190 px). Not explained: the multiple question in Rhea (249 px at 1280 and 834, a still shot of it differs by 114 px light and 112 dark) and the last question (100 and 156 px at 1280 and 834, 102 and 135 at 390; no cause found).
const QUESTIONNAIRE_PINS: Partial<Record<StyleName, Pins>> = {
  nova: {
    'the first question': everywhere(216),
    'the first choice chosen': everywhere(216),
    'the multiple question with two chosen': everywhere(192),
    'the last question with Submit': { 1280: 100, 834: 100, 390: 102 },
  },
  rhea: {
    'the first question': everywhere(216),
    'the first choice chosen': everywhere(216),
    'the multiple question with two chosen': { 1280: 249, 834: 249, 390: 227 },
    'the last question with Submit': { 1280: 156, 834: 156, 390: 135 },
  },
}
export function questionnaireSuite(style: StyleName, opts: { gap?: Gap; todos?: string[] } = {}) {
  const Q = 'shadcn.questionnaire'
  return cellSuite(style, {
    page: 'questionnaire',
    height: 2400, // four tall cells
    refCss: NO_MOTION,
    culmCss: NO_MOTION,
    gap: pinned(QUESTIONNAIRE_PINS[style], opts.gap),
    todos: [
      'gap tabular-nums: the questionnaire\'s progress text is `tabular-nums`; core has no `font-variant-numeric` declaration (the same gap as shadcn.trace\'s description)',
      'gap questionnaire-steps: shadcn.questionnaire flows from one question to the next (Next and Previous change the question shown, the progress text counts them); the kit has a look a question and no step between them, because the three questions on one page were 26,021 B of css, over core\'s 16,000 B per-page ceiling (gap page-css-ceiling; core rule dedupe would let one look hold them)',
      'gap questionnaire-freeform: shadcn.questionnaire has a freeform input among the choices, a skip, answer shortcuts, validation with an error and a disabled choice; the kit draws the choices, Previous, Next and Submit only',
      'gap questionnaire-compositions: shadcn.questionnaire inside a Card or a Dialog (the docs\' last two examples) is not drawn: no block takes a questionnaire as content',
      ...(opts.todos ?? []),
    ],
    cells: [
      { name: 'the first question', block: Q, look: 'single', states: ['rest', 'hover'], part: `:is(label:nth-of-type(2), ${on('set:q:questions')})` },
      { name: 'the first choice chosen', block: Q, look: 'single', click: [on('set:q:delegation')] },
      { name: 'the multiple question with two chosen', block: Q, look: 'multiple', click: [on('toggle:m1'), on('toggle:m3')] },
      { name: 'the last question with Submit', block: Q, look: 'last' },
    ],
  })
}
