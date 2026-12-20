import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { gate, type State } from '@culmjs/ui-base'
import { fails, noOutline, refPage, type NamedGap } from './exact-style.ts'

// The exact spec of shadcn.sheet in a style: the kit's open sheet against the style's sheet*-open.html (new-york: reference/shadcn/, Radix; nova and rhea: Base UI), on each side. The sheet is flush with the viewport's edges, so the gate clips with its padding stopped at the edge (`edge`), and the slide takes up to 500 ms, so it reads the box 700 ms after the click (`settle`).
// A part is `reference selector, culm selector` (each page matches only its own). The Culm sheet IS the content: dialog > header, footer, close X (the body is an optional part, absent at first, a form between header and footer when shown).
export const SIDES = ['right', 'left', 'top', 'bottom'] as const
export type SheetSide = (typeof SIDES)[number]
const PAGE = (side: SheetSide) => (side === 'right' ? 'sheet-open' : `sheet-${side}-open`)
const SEL = {
  content: '[data-slot=sheet-content], dialog',
  header: '[data-slot=sheet-header], dialog > :nth-child(1)',
  title: '[data-slot=sheet-title], dialog h2',
  description: '[data-slot=sheet-description], dialog h2 + p',
  footer: '[data-slot=sheet-footer], dialog > :nth-last-child(2)',
  save: '[data-slot=sheet-footer] > :nth-child(1), dialog > :nth-last-child(2) > :nth-child(1)',
  dismiss: '[data-slot=sheet-footer] > :nth-child(2), dialog > :nth-last-child(2) > :nth-child(2)',
  close: '[data-slot=sheet-content] > :last-child, dialog > :last-child',
}
// new-york's body holds the two rows; nova's and rhea's is a `px-*` div that holds a FieldGroup of the two fields
const FORM_SEL = (style: StyleName) => ({
  content: SEL.content,
  header: SEL.header,
  body: '[data-slot=sheet-content] > :nth-child(2), dialog > form',
  name: `${style === 'new-york' ? '[data-slot=sheet-content] > :nth-child(2) > :nth-child(1)' : '[data-slot=field-group] > :nth-child(1)'}, dialog > form > :nth-last-child(2)`,
  username: `${style === 'new-york' ? '[data-slot=sheet-content] > :nth-child(2) > :nth-child(2)' : '[data-slot=field-group] > :nth-child(2)'}, dialog > form > :nth-last-child(1)`,
  footer: SEL.footer,
})
const REST: State[] = ['rest']
const ALL3: State[] = ['rest', 'hover', 'focus-visible']
const OPEN = ['main button']
const withCss = (h: string, css: string) => h.replace('</head>', `<style>${css}</style></head>`)

// The gaps of the sheet that are not a pixel in any cell above (each also has a SOURCE.md bullet, a README mark and a bullet in the stable plan)
const TODOS = (style: StyleName) => [
  `gap drawer-close-ms (sheet${style === 'new-york' ? '' : '; nova and rhea close in 200 ms as they open, so only New York shows it'}): shadcn's New York sheet opens in 500 ms (\`data-[state=open]:duration-500\`) and closes in 300 ms (\`data-[state=closed]:duration-300\`); core's \`transition.opening\` has one length for both ways, so the kit closes in the opening's 500 ms (sheet-motion.spec.ts asserts it part-way)`,
  "gap sheet-overlay-duration: shadcn's overlay fades in 150 ms (`animate-in fade-in-0` names no duration; Base UI's `transition-opacity duration-150`); core's `::backdrop` fades with the panel's own timing (compile/opening.ts), 500 ms in New York and 200 ms in Nova and Rhea (sheet-motion.spec.ts asserts the backdrop's animation length)",
  "gap dialog-sm-breakpoint (sheet): shadcn's `w-3/4` has no cap below 640 px (`sm:max-w-sm` is 384 px from it), so a side sheet is three quarters of a window 513 to 639 px wide; the kit's `maxWidth` is 384 px at every width (core's phone layer ends at 600 px, and an `atWidth` follows its block's width, not the window's); 512 px and under, and 640 px and over, are shadcn's to the pixel (sheet-behaviour.spec.ts)",
  "gap sheet-scroll-lock: Radix's dialog locks the page behind an open sheet (react-remove-scroll sets `data-scroll-locked`, the body stops scrolling); a native modal <dialog> makes the page inert but a wheel over the backdrop still scrolls the document (sheet-behaviour.spec.ts: scrollY moves with the sheet open)",
  "gap sheet-focus-wrap: Radix's FocusScope wraps Tab at once from the last control to the first; in Chrome a native modal dialog lets one Tab press go to the browser's own UI (the document's body is the active element) before it comes back to the first control; the page behind is never reached (sheet-behaviour.spec.ts)",
  `gap sheet-initial-focus: with the demo's fields shown the first thing the dialog focuses is core's honeypot input of the form (an off-screen text field named "Leave this empty", also in Chrome's accessibility tree), where Radix focuses the Name input; with no fields the first control is Save changes, as shadcn's. Fixed in the next core pack (the honeypot's label becomes inert); no workaround here, and sheet-behaviour.spec.ts has a test that fails the day the pack comes`,
  "gap sheet-description: the open dialog has an accessible name (its title) and no accessible description; Radix's content points `aria-describedby` at SheetDescription. Core's dialog layer writes `aria-labelledby` and no `aria-describedby` (sheet-behaviour.spec.ts reads Chrome's tree)",
  "gap field-control-weight (sheet): the demo's fields take their label's type (14 px, weight 500, leading-snug) on the control, because core's field has one type for the label and the control: typed text and the placeholder are weight 500 and a line of 19.25 / 22 px where shadcn's are 400 and 20 / 24 px (`font-medium` is on the label only). text-parity.ts names each element",
  "gap sheet-close-webkit: in WebKit (Safari's engine, WKWebView) the opening slides and fades as in Chrome (sampled: New York 384 px to 0 in about 500 ms, Nova and Rhea 40 px and a fade in about 200 ms) but the closing is at once: core's `display: none` on a closed dialog takes effect with no leave transition there. Known core behaviour; Chrome plays the closing (sheet-motion.spec.ts)",
  "gap sheet-content: the sheet holds the docs demo's content (title, description, the two fields, Save changes and Close, the X). The sheet-side example's body (a 4-column grid, right-aligned labels), the base example's long scrolling body inside a top or bottom sheet (`max-h-[50vh]`, `overflow-y-auto`) and a header-only sheet are arrangements of the kit's parts or other bodies, not settings (a sheet taller than the window scrolls, `overflow: scroll-y` on the panel, and a top or bottom sheet stops at 100vh: shadcn's has no setting for it, its author adds `overflow-y-auto`, as its sides example does with `max-h-[50vh]`)",
  "gap rtl (sheet): no direction setting. On a page compiled for a right-to-left language core also moves the border to the facing side, and the right sheet rests at the left edge (`margin-inline-start: auto` and the dialog's inset follow the direction) where shadcn's `right-0` is physical; its slide is not mirrored: a `move` is physical, so the right sheet enters from inside the page (New York x 384 to 0, Nova and Rhea 40 to 0) and the left one does the reverse. Whether shadcn's own RTL example mirrors them was not run. Ask core: mirror `move`'s x with the direction (see task-text-parity.md, the document for core)",
  "gap dialog-form-save (sheet): the footer buttons are commands that close the sheet; Save changes does not submit the form (the dialog's gap dialog-form-save)",
]
export function sheetSuite(style: StyleName, opts: { gap?: NamedGap; todos?: string[]; keepOutline?: boolean } = {}) {
  for (const t of [...TODOS(style), ...(opts.todos ?? [])]) test.todo(t)
  const gap = opts.gap ?? (() => undefined)
  const bare = opts.keepOutline ? (h: string) => h : noOutline
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  function culmPage(side: SheetSide = 'right', settings: [string, string][] = [], centre = false): string {
    const site = emptySite('Ada', look)
    site.centreMaxWidth = centre
    const root = site.pages[0].root
    root.style = { base: { padding: 24, gap: 16 } }
    const r = insertBlock(registry, 'shadcn.sheet', side, 's1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let block = r.root
    for (const [k, v] of settings) {
      const s = applySetting(registry, block, k, v)
      assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
      block = s.root
    }
    root.children = [block]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }
  const pages: Record<string, string> = {}
  before(async () => {
    for (const n of ['sheet', 'sheet-open', 'sheet-left-open', 'sheet-top-open', 'sheet-bottom-open', 'sheet-form-open', 'sheet-no-x-open']) pages[n] = await refPage(style, n)
  })
  const run = (title: string, label: string, reference: () => string, culm: () => string, selector: string, states: State[]) =>
    test(`${style} shadcn.sheet ${title}`, { timeout: 240_000 }, async (t) => {
      const cells = await gate({ reference: reference(), culm: culm(), selector, states, click: OPEN, edge: true, settle: 700 })
      assert.equal(cells.length, 6 * states.length)
      t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
      assert.deepEqual(fails(cells, (c) => gap(label, c), `${style} sheet ${label}`), [])
    })
  // the right side (the default): every part, the buttons and the close X also on hover and focus-visible
  for (const part of ['content', 'header', 'title', 'description', 'footer'] as const) run(`right open: ${part} matches shadcn at rest in every cell`, part, () => bare(pages['sheet-open']), () => bare(culmPage('right')), SEL[part], REST)
  for (const part of ['save', 'dismiss', 'close'] as const) run(`right open: ${part} at rest, hover and focus-visible`, part, () => bare(pages['sheet-open']), () => bare(culmPage('right')), SEL[part], ALL3)
  // the other sides: the box and what sits at its edges
  for (const side of ['left', 'top', 'bottom'] as const)
    for (const part of ['content', 'header', 'footer', 'close'] as const) run(`${side} open: ${part} matches shadcn at rest in every cell`, `${side} ${part}`, () => bare(pages[PAGE(side)]), () => bare(culmPage(side)), SEL[part], REST)
  run('no X: content at rest', 'no X: content', () => bare(pages['sheet-no-x-open']), () => bare(culmPage('right', [['showClose', '']])), SEL.content, REST)
  // the demo's body (setting `fields`): shadcn's rows are `grid gap-3` (new-york) and a Field's own gap (nova 8, rhea 12): core's `gap` on a field is the style's own, so the cells are measured as rendered
  const formRef = () => withCss(bare(pages['sheet-form-open']), 'input{caret-color:transparent!important}')
  const formCulm = () => withCss(bare(culmPage('right', [['fields', 'show']], true)), 'input{caret-color:transparent!important}')
  for (const part of ['content', 'body', 'name', 'username', 'footer'] as const) run(`with the demo's body: ${part} at rest`, `body ${part}`, formRef, formCulm, FORM_SEL(style)[part], REST)
  test(`${style} shadcn.sheet closed: the trigger at rest, hover and focus-visible`, { timeout: 240_000 }, async (t) => {
    const cells = await gate({ reference: bare(pages.sheet), culm: bare(culmPage()), selector: 'main button', states: ALL3 })
    assert.equal(cells.length, 18)
    t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
    assert.deepEqual(fails(cells, (c) => gap('trigger', c), `${style} sheet trigger`), [])
  })
  return { culmPage, registry }
}
