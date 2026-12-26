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
  /** selectors for the whole page (not the cell), clicked before `click`: the kit's cells above are in a state of their own where the reference's are static, and a cell's top moves with them */
  before?: string[]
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
    const pinned = pin(c)
    if (process.env.CULM_PINS && (c.over > MAX_OVER || pinned !== undefined)) console.log(`PIN ${label} ${c.state} ${c.scheme} ${c.width} ${c.over} pinned=${pinned ?? ''}`)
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
      // CULM_SHEETS=<dir>: each cell's shots go to <dir>/<page>/<cell>/ (the gate's CULM_DUMP), where ai-sheets.py puts the two side by side
      if (process.env.CULM_SHEETS) process.env.CULM_DUMP = `${process.env.CULM_SHEETS}/${o.page}/${c.name.replace(/[^a-z0-9]+/gi, '-')}`
      const cells = await gate({
        reference: withCss(reference, o.refCss ?? ''),
        culm: withCss(culm, o.culmCss ?? ''),
        selector: sel,
        states,
        pause: c.pause,
        click: [...(c.before ?? []), ...(c.click ?? []).map((s) => `${sel} ${s}`)],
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
    // pinned: the description's digits (gap tabular-nums: shadcn's `tabular-nums` makes "+12 -3" 45 px wide, the kit's 42; 226 and 228 px over)
    gap: (name, c) => (name === 'a line with a description' ? (c.scheme === 'light' ? 226 : 228) : opts.gap?.(name, c)),
    todos: [
      'gap tabular-nums: core has no `font-variant-numeric` declaration, so a trace description\'s digits are proportional (45 px against 42 px for "+12 -3"; 226 and 228 px over)',
      'gap trace-content-slide: shadcn.trace\'s collapsible content slides its height in 200 ms on Tailwind\'s default curve cubic-bezier(0.4,0,0.2,1). Core\'s `details` opening slide cannot draw the row (its summary is text with one trailing icon that turns 180 degrees: no leading 16 px icon, no 90 degree chevron, no description, and `open` styles only the details itself), and a state-hidden node is display: none, which never transitions; so the detail fades in over 200 ms, on core\'s ease-out (a motion step takes linear, ease-out or expo-out only, written cubic-bezier(.333,.667,.667,1))',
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
  // Every line is `overflow: visible`, so no line scrolls on its own, and the content has `scrollbar: thin` and `edgeFade` like shadcn's `scrollbar-thin scroll-fade-x`: the cells 2, 4, 6 and 7 are 0 px at every width.
  // 390 px, plain and floating actions (the one look whose code overflows the box and has no row padding of its own): the end fade is at 0.589 of its length in the kit and 0.836 in shadcn at scroll 0 (measured, `mask-image` of the scroller). Core's fade follows the scroll range, and a flex column scroller's scrollable width leaves out its end padding (scrollWidth 395 against the reference's 411, the `pre`'s 16 px end padding): the last 30 px of the one overflowing line, x 315 to 346, differ by up to 60 levels. Tried and not closed: the padding on the code node, a row with the padding, a 16 px spacer, `width: fit` (none changed scrollWidth). Rhea 118 light, 121 dark; Nova 128.
  // Rhea's destructive cell in dark is 29 px over at every width: the clamped hex of an out-of-gamut oklch under a 10% fill (gap destructive-gamut).
  rhea: {
    plain: { 390: 121 },
    'floating actions|rest': { 390: 121 },
    'floating actions|hover': { 390: 121 },
    destructive: everywhere(29),
  },
  nova: {
    plain: { 390: 128 },
    'floating actions|rest': { 390: 128 },
    'floating actions|hover': { 390: 128 },
  },
}
export function codeBlockSuite(style: StyleName, opts: { gap?: Gap; todos?: string[] } = {}) {
  const B = 'shadcn.code-block'
  const button = '[data-slot=button], button'
  return cellSuite(style, {
    page: 'code-block',
    css: ['attachment-utilities.css'],
    height: 3000, // eight cells, a column taller than the 900 px viewport
    // each line is `overflow: visible` in the kit (core's `pre` would scroll on its own); the content is the one scroller. both pages' scrollbars are hidden, so the box and the text are compared (the track's colours are not)
    refCss: NO_SCROLLBAR + NO_MOTION,
    culmCss: NO_SCROLLBAR + NO_MOTION,
    // pinned (CULM_PINS=1 prints the numbers), see CODE_BLOCK_PINS.
    gap: pinned(CODE_BLOCK_PINS[style], opts.gap),
    todos: [
      'gap destructive-gamut: shadcn.code-block\'s dark destructive fill is `bg-destructive/10` on oklch(0.704 0.191 22.216), which is out of gamut by 1.42 of 255; the palette holds its per-channel clamp #ff6467 (SOURCE.md, Conversion R4), and core takes hex colours only. Under a 10% fill enough pixels cross the gate\'s floor: Rhea\'s destructive cell is 29 px over in dark at every width (Nova has no fill); the exact oklch as the fill gives 0 px',
      'gap code-block-actions-noscript: shadcn.code-block\'s floating actions are `opacity-0` until the block is hovered or holds focus (`group-hover`, `group-focus-within`, CSS only); the kit reveals them with a states-script trigger (`data-s-reveal`), because core refuses a focusWithin opacity ("a focusWithin layer changes paint only"). Without the states script the actions stay at opacity 0 and the copy button, a script action, does nothing either: a visitor with JS off, and the editor canvas. The canvas (compile mode \'edit\') ships no scripts (compile/page.js: scripts only when mode is \'live\'; "the editor\'s canvas runs none"), writes data-s-reveal="off", and a read of node_modules/@culmjs/core and tools finds no state preview there, so an author cannot see the actions they placed. Settled: the rest state stays hidden (an inverted default shown at rest flashes visible on every load); the fix is a core or editor one (show `when` states in edit mode, or a CSS-only focus-within opacity)',
      'gap code-block-copy-check: shadcn.code-block\'s copy button shows a check icon after a copy; core\'s copy shows the button\'s words (`done`), the icon stays',
      'gap code-block-wrap: shadcn.code-block has a `wrap` option (`whitespace-pre-wrap`); a core code text is a `pre`, which never wraps',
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
/** Next steps by one, over the three steps (the one shared button outside the panels) */
const NEXT = 'step:step:1.1.2.3'
const on = (action: string) => `[data-s-on="click:${action}"]`
// pinned (CULM_PINS=1 prints the numbers). Causes: (1) the progress text "Question N of 3", `tabular-nums` on shadcn's page, where core has no `font-variant-numeric` (gap tabular-nums): 216 px in every cell with the text. (2) a checked row's edge (gap questionnaire-checked-border): shadcn draws the border and the fill in one box, the kit's Checked layer lies over the row's own border. Nova: only the four rounded corners of each checked row, 3 to 10 levels (a probe's diff has no straight-edge pixel): 273 and 262 are the 216 plus about 57 px a checked row. Rhea: its translucent border over the row's own: light 2 levels, dark 10 levels lighter, along the whole outline: 1,406 and 2,490. The last cell is `before`-clicked (cell 3 to its second question) because the kit's cells above sit in a state of their own: without it cell 4 is half a pixel lower than the reference's (y 1452.0 against 1413.5) and 7,121 / 7,132 px at 390.
// Also in Nova's 'the first choice chosen', +65 px over the 273 of a dot drawn as a child: gap questionnaire-radio-ring.
const QUESTIONNAIRE_PINS: Partial<Record<StyleName, Pins>> = {
  nova: {
    'the first question': everywhere(216),
    'the first choice chosen': everywhere(338),
    'the multiple question with two chosen': everywhere(262),
    'the last question with Submit': everywhere(56),
  },
  rhea: {
    'the first question': everywhere(216),
    'the first choice chosen': { 1280: 1406, 834: 1406, 390: 1106 },
    'the multiple question with two chosen': { 1280: 2490, 834: 2490, 390: 1807 },
    'the last question with Submit': everywhere(52),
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
      ...(style === 'nova' ? ["gap questionnaire-radio-ring: shadcn draws a picked radio as a filled disc with its dot on it; in Nova and New York the kit draws one box whose thick primary border is the ring round a primary-foreground dot. Same shape, at once, with anti-aliased edges some levels apart (+65 px over a picked row in Nova; 10x shows no difference of shape). Rhea, whose dot has its own size in dark, draws the dot as a child. Reason: the child dot costs about 250 B a page in Nova, which takes pairs of blocks that fit over core's 16,000 B ceiling."] : []),
      'gap questionnaire-checked-border: shadcn draws a checked choice\'s border and fill as one box (the fill under the border); the kit draws the row\'s own border and a Checked layer above it, so the checked edge is a few levels off: Nova at the four corners only (3 to 10 levels), Rhea along the outline (light 2 levels, dark 10 lighter). Fix path (the re-review, measured at 1280 on Rhea\'s first-choice cell): an opaque border colour on the layer, primary/40 over primary/10 over the background composited in sRGB, takes Rhea dark from 1,183 to 196 px a checked row (corners only); Rhea light keeps the translucent border (59 px against 207 px opaque). A hex fit is tied to the neutral base, so the composite is a palette value per base, light and dark, used in the layer\'s dark layer; the palette is at its cap, so it is not built. Or one box with a border that changes by state (a `when` on the row: nine more rule sets) or a lighter flow',
      'gap questionnaire-step-focus: shadcn focuses the newly active question after Next or Previous; core has no focus action. The kit has one Previous and one Next outside the panels (stepping by one), so a keyboard user\'s focus stays on the button they pressed, except where it gives way: Next on stepping to question 3 (Submit takes its place) and Previous on stepping to question 1, where focus falls to the page. Needs a focus action or a `focus` target on a step trigger',
      'gap questionnaire-submit: shadcn.questionnaire\'s Root is a native form that validates every enabled item and, on failure, keeps or opens the invalid one; its Submit posts the answers. The kit\'s Submit is a link (`submitLink`): it neither validates nor sends the answers, so Next, Next, Submit with nothing answered leaves the page and no answer is ever sent. Needs form fields that hold the answers (see gap questionnaire-answer-state) and a form submit core can run while the panels step',
      'gap questionnaire-answer-state: shadcn.questionnaire\'s choices are native radios and checkboxes, so the chosen answer is exposed to a screen reader as checked. The kit\'s choices are buttons that set a page state: a single choice has no checked or pressed state, and a multiple one gets core\'s aria-expanded from its toggle. The look is exact; the semantics are not',
      'gap questionnaire-freeform: shadcn.questionnaire has a freeform input among the choices, a skip, answer shortcuts, validation with an error and a disabled choice; the kit draws the choices, Previous, Next and Submit only',
      'gap questionnaire-compositions: shadcn.questionnaire inside a Card or a Dialog (the docs\' last two examples) is not drawn: no block takes a questionnaire as content',
      ...(opts.todos ?? []),
    ],
    cells: [
      { name: 'the first question', block: Q, look: 'steps', states: ['rest', 'hover'], part: `:is(label:nth-of-type(2), ${on('set:q1:questions')})` },
      { name: 'the first choice chosen', block: Q, look: 'steps', click: [on('set:q1:delegation')] },
      { name: 'the multiple question with two chosen', block: Q, look: 'steps', click: [on(NEXT), on('toggle:m1'), on('toggle:m3')] },
      { name: 'the last question with Submit', block: Q, look: 'steps', before: [`main > div > :nth-child(3) ${on(NEXT)}`], click: [on(NEXT), on(NEXT)] },
    ],
  })
}
