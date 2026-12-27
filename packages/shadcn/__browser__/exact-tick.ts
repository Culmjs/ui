import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { buildReference, gate, MAX_OVER, type Cell, type State } from '@culmjs/ui-base'
import { PIN_SLACK } from './exact-style.ts'

// The exact specs of the tick controls and the slider (checkbox, radio-group, switch, slider) in one style: the kit's drawn controls against the style's reference page, the same cells, widths and limit as the other
// exact specs (exact-style.ts). A cell core cannot draw is pinned (`gap`), never dropped; one thin spec file per block and style calls `tickSuite`.
const refDir = (style: StyleName) => new URL(`../../base/gate/reference/${style === 'new-york' ? 'shadcn' : `shadcn-${style}`}/`, import.meta.url)
const refPage = (style: StyleName, name: string) => buildReference(readFileSync(new URL(`${name}.html`, refDir(style)), 'utf8'), readFileSync(new URL('theme.css', refDir(style)), 'utf8'))

export const ALL3: State[] = ['rest', 'hover', 'focus-visible']
// the browser outline and the caret are removed from both pages (outline-none: SOURCE.md, Gaps); the caret blink must not decide a cell
export const TICK_CSS = '*:focus-visible{outline:none!important}*{caret-color:transparent!important}'

/** A gap cell is pinned (largest of three runs, see STYLES.md): it fails above `max(MAX_OVER, pin + PIN_SLACK)`; a cell with no pin fails above MAX_OVER. `CULM_PINS=1` prints `PIN <label> <state> <scheme> <width> <over>`. */
export type TickGap = (cell: string, c: Cell) => number | undefined
export const pinTable = (table: Record<string, Partial<Record<State, { light?: number; dark?: number }>>>): TickGap => (name, c) => table[name]?.[c.state]?.[c.scheme]

export const fails = (cells: Cell[], pin: (c: Cell) => number | undefined = () => undefined, label = '') =>
  cells.flatMap((c) => {
    const pinned = pin(c)
    if (process.env.CULM_PINS && (c.over > MAX_OVER || pinned !== undefined)) console.log(`PIN ${label} ${c.state} ${c.scheme} ${c.width} ${c.over} pinned=${pinned ?? ''}`)
    const limit = pinned === undefined ? MAX_OVER : Math.max(MAX_OVER, pinned + PIN_SLACK)
    return c.over > limit ? [`${c.width}px ${c.scheme} ${c.state}: ${c.over} px over${pinned === undefined ? '' : ` (pinned ${pinned}, limit ${limit})`}`] : []
  })

export type TickCell = { name: string; n: number; settings: [string, string | number | boolean][]; states: State[]; /** the element the cell measures; default: the control */ whole?: boolean; /** the reference's element, when it is not the control (the slider's track) */ refSel?: (n: number) => string; culmSel?: (n: number) => string; /** css for this cell's Culm page only */ culmCss?: string }

export function tickSuite(
  style: StyleName,
  o: {
    block: string
    page: string
    cells: TickCell[]
    /** the control of the reference's cell n, and the Culm page's */
    ref: (n: number) => string
    culm: (n: number) => string
    /** props every control carries on the Culm page (a blank label, a posted name of its own, the radio's two blank options) */
    props?: (id: string) => Record<string, unknown>
    refCss?: string
    culmCss?: string
    /** leave the kit's own focus outline on the Culm page (the switch's focus edge) */
    keepOutline?: boolean
    gap?: TickGap
    todos?: string[]
  },
) {
  for (const t of o.todos ?? []) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const gap = o.gap ?? (() => undefined)
  let reference: string
  before(async () => {
    reference = await refPage(style, o.page)
  })
  function control(id: string, settings: TickCell['settings']): Node {
    const r = insertBlock(registry, o.block, 'default', id)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let root = r.root
    for (const [k, v] of settings) {
      const s = applySetting(registry, root, k, v)
      assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
      root = s.root
    }
    // test setup: the control alone, with no words (a bare field has a placeholder for its name), and a posted name of its own (a form posts a tick box under a name no other field has)
    root.props = { ...root.props, label: '', placeholder: 'Agree', post: id, ...(o.props?.(id) ?? {}) }
    return root
  }
  /** One control per page position, in a form with `centreMaxWidth` on as on every `culm init` site. */
  function culmPage(): string {
    const site = emptySite('Ada', look)
    site.centreMaxWidth = true
    const root = site.pages[0].root
    root.style = { base: { padding: 24 } }
    const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
    assert.ok(f.ok)
    f.root.style = { base: { gap: 16 } }
    f.root.children = o.cells.filter((c, i) => o.cells.findIndex((d) => d.n === c.n) === i).map((c) => control(`c${c.n}`, c.settings))
    root.children = [f.root]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }
  // the switch keeps the kit's own focus outline on the Culm page (its focus edge is an outline): only the reference's is stripped
  const withCss = (html: string, css = '', keep = false) => html.replace('</head>', `<style>${keep ? TICK_CSS.replace('*:focus-visible{outline:none!important}', '') : TICK_CSS}${css}</style></head>`)
  for (const c of o.cells)
    test(`${style} ${o.block} ${c.name} matches shadcn in ${c.states.length === 1 ? 'its rest cell' : 'every cell'}`, { timeout: 300_000 }, async (t) => {
      const cells = await gate({ reference: withCss(reference, o.refCss), culm: withCss(culmPage(), (o.culmCss ?? '') + (c.culmCss ?? ''), o.keepOutline), selector: `${(c.refSel ?? o.ref)(c.n)}, ${(c.culmSel ?? o.culm)(c.n)}`, states: c.states })
      assert.equal(cells.length, 6 * c.states.length) // 3 widths x 2 schemes x states
      t.diagnostic(cells.map((x) => `${x.width} ${x.scheme} ${x.state}: ${x.over}`).join(', '))
      assert.deepEqual(fails(cells, (x) => gap(c.name, x), `${style} ${o.block} ${c.name}`), [])
    })
  return { culmPage, registry, look, reference: () => reference }
}

type Opts = { gap?: TickGap; todos?: string[]; refCss?: string; culmCss?: string }

// checkbox.html: children 1 unchecked, 2 checked, 3 disabled, 4 aria-invalid, 5 checked and aria-invalid, 6 checked and disabled. The element is the <button> of the reference, the native <input> on the Culm side.
export const checkboxSuite = (style: StyleName, o: Opts = {}) =>
  tickSuite(style, {
    block: 'shadcn.checkbox',
    page: 'checkbox',
    cells: [
      { name: 'unchecked', n: 1, settings: [], states: ALL3 },
      { name: 'checked', n: 2, settings: [['checked', true]], states: ALL3 },
      { name: 'disabled', n: 3, settings: [['disabled', true]], states: ['rest'] },
      { name: 'aria-invalid', n: 4, settings: [['invalid', true]], states: ALL3 },
      { name: 'checked and aria-invalid', n: 5, settings: [['checked', true], ['invalid', true]], states: ALL3 },
      { name: 'checked and disabled', n: 6, settings: [['checked', true], ['disabled', true]], states: ['rest'] },
    ],
    ref: (n) => `main > div > button:nth-child(${n})`,
    culm: (n) => `main form > label:nth-child(${n + 2}) > input`,
    ...o,
  })

// radio-group.html: children 1 two items, none checked; 2 the first checked; 3 disabled; 4 aria-invalid; 5 the first checked and aria-invalid. The element is the first item; `group` cells measure the whole group (its gap).
export const radioSuite = (style: StyleName, o: Opts = {}) =>
  tickSuite(style, {
    block: 'shadcn.radio-group',
    page: 'radio-group',
    cells: [
      { name: 'unchecked', n: 1, settings: [], states: ALL3 },
      { name: 'checked', n: 2, settings: [['value', 'one']], states: ALL3 },
      { name: 'disabled', n: 3, settings: [['disabled', true]], states: ['rest'] },
      { name: 'aria-invalid', n: 4, settings: [['invalid', true]], states: ALL3 },
      { name: 'checked and aria-invalid', n: 5, settings: [['value', 'one'], ['invalid', true]], states: ALL3 },
      // new-york's page sets `items-start` on the column, so its group is as wide as one item (16 px); nova's and rhea's are `w-full`. The Culm group is always full width: the cell measures the group's height (the gap), at the reference's width.
      { name: 'the group', n: 2, settings: [['value', 'one']], states: ['rest'], refSel: (n) => `main > div > div:nth-child(${n})`, culmSel: (n) => `main form > fieldset:nth-child(${n + 2})`, ...(style === 'new-york' ? { culmCss: 'main form > fieldset{width:16px}' } : {}) },
    ],
    ref: (n) => `main > div > div:nth-child(${n}) > button:nth-child(1)`,
    culm: (n) => `main form > fieldset:nth-child(${n + 2}) > label:nth-child(1) > input`,
    props: () => ({ options: [{ value: 'one', label: ' ' }, { value: 'two', label: ' ' }] }),
    ...o,
  })

// switch.html: children 1 unchecked, 2 checked, 3 disabled, 4 aria-invalid, 5 size sm, 6 size sm checked.
export const switchSuite = (style: StyleName, o: Opts = {}) => {
  // Chrome's partial raster draws the corner pixels of the invalid focus ring differently from run to run (nova 386 to 410 px over, rhea 140 to 156, on both pages); without it every shot is the same.
  // shortcut: setting CULM_CHROME_ARGS also leaves scrollbars in the page (base chrome.ts); the switch pages scroll nothing. Move the flag into chrome.ts if another spec shows the same noise.
  process.env.CULM_CHROME_ARGS = [process.env.CULM_CHROME_ARGS, '--disable-partial-raster'].filter(Boolean).join(' ')
  return tickSuite(style, {
    block: 'shadcn.switch',
    page: 'switch',
    cells: [
      { name: 'unchecked', n: 1, settings: [], states: ALL3 },
      { name: 'checked', n: 2, settings: [['checked', true]], states: ALL3 },
      { name: 'disabled', n: 3, settings: [['disabled', true]], states: ['rest'] },
      { name: 'aria-invalid', n: 4, settings: [['invalid', true]], states: ALL3 },
      { name: 'size sm', n: 5, settings: [['size', 'sm']], states: ALL3 },
      { name: 'size sm checked', n: 6, settings: [['size', 'sm'], ['checked', true]], states: ALL3 },
    ],
    ref: (n) => `main > div > button:nth-child(${n})`,
    culm: (n) => `main form > label:nth-child(${n + 2}) > input`,
    keepOutline: style !== 'rhea',
    ...o,
  })
}

// slider.html: children 1 value 50, 2 value 25, 3 value 100, 4 disabled at 50. The reference's element is the track (the thumb overflows it by less than the gate's 6 px padding); the Culm control is the track too.
export const sliderSuite = (style: StyleName, o: Opts = {}) =>
  tickSuite(style, {
    block: 'shadcn.slider',
    page: 'slider',
    cells: [
      // the reference's track is not focusable (its thumb is), so the focus-visible ring is the slider-thumb gap and is not measured; hover over the middle is over the thumb
      { name: 'value 50', n: 1, settings: [['value', 50]], states: ['rest', 'hover'] },
      { name: 'value 25', n: 2, settings: [['value', 25]], states: ['rest'] },
      { name: 'value 100', n: 3, settings: [['value', 100]], states: ['rest'] },
      { name: 'disabled', n: 4, settings: [['value', 50], ['disabled', true]], states: ['rest'] },
    ],
    ref: (n) => `main > div > [data-slot=slider]:nth-child(${n}) [data-slot=slider-track]`,
    culm: (n) => `main form > label:nth-child(${n + 2}) > input`,
    ...o,
  })
