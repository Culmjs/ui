import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { PHOTO } from './photo.ts'
import { buildReference, gate, MAX_OVER, openPage, type Cell, type State } from '@culmjs/ui-base'

// The exact specs of a style other than New York: the kit's build for the style against the style's reference page (packages/base/gate/reference/shadcn-<style>/),
// the same cells, widths and limit as the New York specs (exact-button.spec.ts, exact-card.spec.ts). One thin spec file per style and block calls these.
const REF = (style: string) => new URL(`../../base/gate/reference/${style === 'new-york' ? 'shadcn' : `shadcn-${style}`}/`, import.meta.url)
const refPage = (style: string, name: string) => buildReference(readFileSync(new URL(`${name}.html`, REF(style)), 'utf8'), readFileSync(new URL('theme.css', REF(style)), 'utf8'))

const VARIANTS = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link']
const SIZES = ['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg']
// button.html: children 1-6 are the variants at size default, 7-14 the sizes at variant default
const nth = (n: number) => `main > div > :nth-child(${n})`
/** A gap cell is pinned: the pixels over measured when the gap was recorded. It fails above `max(MAX_OVER, pinned + PIN_SLACK)`, so a regression in a gap cell fails and the gap stays recorded. A cell with no pin fails above MAX_OVER. */
export const PIN_SLACK = 10
export type Pin = number | undefined
/** `CULM_PINS=1` prints every cell over the limit as `PIN <label> <state> <scheme> <width> <over>`: how the pins are measured (STYLES.md). */
export const fails = (cells: Cell[], pin: (c: Cell) => Pin = () => undefined, label = '') =>
  cells.flatMap((c) => {
    if (process.env.CULM_PINS && c.over > MAX_OVER) console.log(`PIN ${label} ${c.state} ${c.scheme} ${c.width} ${c.over}`)
    const pinned = pin(c)
    const limit = pinned === undefined ? MAX_OVER : Math.max(MAX_OVER, pinned + PIN_SLACK)
    return c.over > limit ? [`${c.width}px ${c.scheme} ${c.state}: ${c.over} px over${pinned === undefined ? '' : ` (pinned ${pinned}, limit ${limit})`}`] : []
  })
/** `gap(variant, cell)`: the pinned count of a cell core cannot draw in this style, or `undefined` for a cell that must be exact. */
export type Gap = (variant: string, cell: Cell) => Pin
/** A pin table by variant, then state, then scheme: `pinsOf({ default: { 'focus-visible': { light: 42, dark: 48 } } })` is a `Gap`. */
export type PinTable = Record<string, Partial<Record<State, { light: number; dark: number }>>>
export const pinsOf = (table: PinTable): Gap => (variant, c) => table[variant]?.[c.state]?.[c.scheme]

// The browser draws its own focus outline on :focus-visible and a node has no outline decl to turn it off (SOURCE.md, gap outline-none): the focus cells are measured with it removed on both pages.
const noOutline = (html: string) => html.replace('</head>', '<style>*:focus-visible{outline:none!important}*{caret-color:transparent!important}</style></head>')

async function withPage(html: string, width: number, run: (page: Awaited<ReturnType<typeof openPage>>) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), 'culm-ui-page-'))
  await writeFile(join(dir, 'index.html'), html)
  const page = await openPage(pathToFileURL(join(dir, 'index.html')).href, width, 844)
  try {
    await run(page)
  } finally {
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}


/** `gap`: the cells core cannot draw in this style (each has a `test.todo`, a SOURCE.md bullet and a README mark): they are measured against their pinned count, not dropped. */
export function buttonSuite(style: StyleName, opts: { gap?: Gap; defaultHeight: number; todos?: string[] }) {
  // a node has no outline decl: the browser's own focus outline is removed on both pages (gap outline-none)
  const bare = noOutline
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const gap = opts.gap ?? (() => undefined)
  // the button itself is the cell on both pages, and takes the focus
  const inner = nth
  let reference: string
  before(async () => {
    reference = await refPage(style, 'button')
  })

  function button(id: string, variant: string, size: string, linked: boolean): Node {
    const r = insertBlock(registry, 'shadcn.button', 'default', id)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let root = r.root
    for (const [key, value] of [['variant', variant], ['size', size], ['label', 'Button']] as const) {
      const s = applySetting(registry, root, key, value)
      assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
      root = s.root
    }
    // an icon size holds one icon and no words, as shadcn's icon buttons hold one svg
    root.props = { ...root.props, ...(linked ? { link: { page: '/' } } : {}), ...(size.startsWith('icon') ? { icon: 'star', iconOnly: true } : {}) }
    return root
  }

  /** The 14 buttons of button.html in the same column: padding 24, gap 16, aligned to the start. */
  function culmPage(linked = true): string {
    const site = emptySite('Ada', look)
    const root = site.pages[0].root
    root.style = { base: { padding: 24, gap: 16, align: 'start' } }
    root.children = [...VARIANTS.map((v) => [v, 'default']), ...SIZES.map((s) => ['default', s])].map(([v, s], i) => {
      const b = button(`b${i + 1}`, v, s, linked)
      return b
    })
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }

  for (const [i, variant] of VARIANTS.entries()) {
    test(`${style} shadcn.button ${variant} at size default matches shadcn in every cell`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference, culm: culmPage(), selector: nth(i + 1), focus: inner(i + 1), states: ['rest', 'hover'] })
      assert.equal(cells.length, 12)
      assert.deepEqual(fails(cells, (c) => gap(variant, c), `${style} ${variant}`), [])
    })
    test(`${style} shadcn.button ${variant} focus ring and border match shadcn with the browser outline removed`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference, culm: bare(culmPage()), selector: nth(i + 1), focus: inner(i + 1), states: ['focus-visible'] })
      assert.equal(cells.length, 6)
      assert.deepEqual(fails(cells, (c) => gap(variant, c), `${style} ${variant}`), [])
    })
  }
  for (const t of opts.todos ?? []) test.todo(t)

  for (const [i, size] of SIZES.entries()) {
    test(`${style} size ${size} matches`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference, culm: culmPage(), selector: nth(VARIANTS.length + i + 1), focus: inner(VARIANTS.length + i + 1), states: ['rest'] })
      assert.deepEqual(fails(cells, () => undefined, `${style} size ${size}`), [])
    })
  }

  test(`${style}: a default button is ${opts.defaultHeight}px tall at 390, margin and all`, async () => {
    await withPage(culmPage(), 390, async (page) => {
      const h = await page.eval<number>(`(() => { const b = document.querySelector(${JSON.stringify(inner(1))}); const m = getComputedStyle(b); return b.getBoundingClientRect().height + parseFloat(m.marginTop) + parseFloat(m.marginBottom) })()`)
      assert.equal(h, opts.defaultHeight)
    })
  })

  test(`${style}: a linkless button compiles to <button type=button>, takes Tab focus, and matches the linked one's pixels`, { timeout: 180_000 }, async () => {
    await withPage(culmPage(false), 390, async (page) => {
      const tag = await page.eval<string>(`(() => { const b = document.querySelector(${JSON.stringify(inner(1))}); return b.tagName + ':' + b.getAttribute('type') })()`)
      assert.equal(tag, 'BUTTON:button')
      await page.focusVisible(inner(1))
      assert.equal(await page.eval<boolean>(`document.querySelector(${JSON.stringify(inner(1))}).matches(':focus-visible')`), true)
    })
    const states: State[] = ['rest', 'hover', 'focus-visible']
    const cells = await gate({ reference: bare(culmPage(true)), culm: bare(culmPage(false)), selector: nth(1), focus: inner(1), states })
    assert.deepEqual(fails(cells), [])
  })

  test(`${style}: each icon size draws an icon and no visible label, at 390 px too`, { timeout: 180_000 }, async () => {
    const site = emptySite('Ada', look)
    site.pages[0].root.children = ['icon', 'icon-xs', 'icon-sm', 'icon-lg'].map((size, i) => {
      const r = insertBlock(registry, 'shadcn.button', 'default', `i${i}`)
      assert.ok(r.ok)
      let root = r.root
      for (const [key, value] of [['label', 'Get started now'], ['size', size]] as const) {
        const s = applySetting(registry, root, key, value)
        assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
        root = s.root
      }
      return root
    })
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok)
    for (const width of [1280, 390])
      for (const scheme of ['light', 'dark'] as const)
        await withPage(compiled.html, width, async (page) => {
          await page.setScheme(scheme)
          const bad = await page.eval<string[]>(`[...document.querySelectorAll('button')].flatMap((b) => {
            const r = b.getBoundingClientRect()
            const out = []
            if (!b.querySelector('svg')) out.push('no svg in ' + b.className)
            if (Math.abs(r.width - r.height) > 0.5) out.push('not square: ' + r.width + ' x ' + r.height)
            for (const n of b.childNodes) {
              if (n.nodeType === 3 && n.textContent.trim()) out.push('bare text ' + n.textContent)
              if (n.nodeType !== 1 || n.tagName === 'svg') continue
              const c = n.getBoundingClientRect(), hidden = c.width <= 1 && c.height <= 1
              if (!hidden) out.push('label visible ' + n.textContent)
            }
            return out
          })`)
          assert.deepEqual(bad, [], `${width} px ${scheme}`)
        })
  })

  // The gate compares two pages that carry the same 150 ms transition, so equal figures cannot show that a shot is settled: right after a hover or a focus a transition runs and the colour is not yet its end value; after the gate's own SETTLE_MS nothing runs.
  test(`${style}: a hover or a focus is mid-transition at once and settled after the gate's SETTLE_MS`, { timeout: 180_000 }, async () => {
    const settle = Number(/const SETTLE_MS = (\d+)/.exec(readFileSync(new URL('../../base/gate/compare.ts', import.meta.url), 'utf8'))![1])
    assert.ok(settle >= 150 + 100, `SETTLE_MS ${settle} must outlast the 150 ms transition`)
    const sel = JSON.stringify(inner(1))
    const probe = `(() => { const b = document.querySelector(${sel}); const cs = getComputedStyle(b); return { running: document.getAnimations().filter((a) => a instanceof CSSTransition && a.playState === 'running' && a.effect.target === b).length, bg: cs.backgroundColor, shadow: cs.boxShadow } })()`
    type Probe = { running: number; bg: string; shadow: string }
    await withPage(bare(culmPage(false)), 1280, async (page) => {
      const rect = await page.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector(${sel}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })()`)
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
      const rest = await page.eval<Probe>(probe)
      await page.hover(rect.x, rect.y)
      const early = await page.eval<Probe>(probe)
      assert.ok(early.running > 0, 'a hover starts a transition on the button')
      await wait(settle)
      const hovered = await page.eval<Probe>(probe)
      assert.equal(hovered.running, 0, 'no transition is running after SETTLE_MS')
      assert.notEqual(hovered.bg, rest.bg, 'the hover colour is the end value')
      assert.notEqual(early.bg, hovered.bg, 'right after the hover the colour is not yet the end value')
      await wait(1000)
      assert.equal((await page.eval<Probe>(probe)).bg, hovered.bg, 'the colour after SETTLE_MS is the final one')
      // focus-visible: the ring is a box-shadow, which transition-all also moves
      await page.hover(1, 1)
      await wait(settle)
      await page.focusVisible(inner(1))
      assert.ok((await page.eval<Probe>(probe)).running > 0, 'a focus starts a transition on the button')
      await wait(settle)
      const focused = await page.eval<Probe>(probe)
      assert.equal(focused.running, 0)
      await wait(1000)
      assert.equal((await page.eval<Probe>(probe)).shadow, focused.shadow, 'the ring after SETTLE_MS is the final one')
      assert.notEqual(focused.shadow, 'none')
    })
  })

  // shadcn's `active:translate-y-px`: core's `pressed` layer (`:active`) with `move`. A real mouse press on the button.
  test(`${style}: pressing a button moves it down 1 px (active:translate-y-px), and not before`, { timeout: 120_000 }, async () => {
    await withPage(bare(culmPage(false)), 1280, async (page) => {
      const sel = JSON.stringify(inner(1))
      const top = () => page.eval<number>(`document.querySelector(${sel}).getBoundingClientRect().top`)
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
      const rect = await page.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector(${sel}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })()`)
      const rest = await top()
      await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rect.x, y: rect.y })
      await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: rect.x, y: rect.y, button: 'left', clickCount: 1 })
      await wait(400)
      const pressed = await top()
      await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: rect.x, y: rect.y, button: 'left', clickCount: 1 })
      await wait(400)
      assert.equal(pressed - rest, 1, 'pressed: 1 px lower')
      assert.equal((await top()) - rest, 0, 'released: back')
    })
  })
}

export function cardSuite(style: StyleName, opts: { todos?: string[] } = {}) {
  for (const t of opts.todos ?? []) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  // card.html: child 1 is the card with a footer button, child 2 the same with a CardAction
  const COMPOSITIONS = [
    { name: 'title, description, content and footer button', look: 'with-action' },
    { name: 'the same with a CardAction', look: 'with-card-action' },
  ]
  let reference: string
  before(async () => {
    reference = await refPage(style, 'card')
  })

  /** The two cards of card.html in the same column: padding 24, gap 16, stretched to the column. */
  function culmPage(): string {
    const site = emptySite('Ada', look)
    const root = site.pages[0].root
    root.style = { base: { padding: 24, gap: 16 } }
    root.children = COMPOSITIONS.map((c, i) => {
      const r = insertBlock(registry, 'shadcn.card', c.look, `c${i + 1}`)
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      return r.root
    })
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }

  for (const [i, c] of COMPOSITIONS.entries()) {
    test(`${style} shadcn.card shadcn-neutral ${c.name} matches shadcn in every cell`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference, culm: culmPage(), selector: nth(i + 1), states: ['rest'] })
      assert.equal(cells.length, 6) // 3 widths x 2 schemes
      assert.deepEqual(fails(cells), [])
    })
  }
  return { culmPage, registry, look }
}

export function kbdSuite(style: StyleName, opts: { gap?: Gap; todos?: string[] } = {}) {
  for (const t of opts.todos ?? []) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const gap = opts.gap ?? (() => undefined)
  // kbd.html: child 1 is the key "K" (as wide as its minimum), 2 the key "Ctrl" (wider), 3 a KbdGroup of Ctrl, Shift and K
  const COMPOSITIONS = [
    { name: 'single key', look: 'key', labels: { label: 'K' } },
    { name: 'single wide key', look: 'key', labels: { label: 'Ctrl' } },
    { name: 'KbdGroup of three keys', look: 'group', labels: { label: 'Ctrl', label2: 'Shift', label3: 'K' } },
  ]
  let reference: string
  before(async () => {
    reference = await refPage(style, 'kbd')
  })
  /** The three of kbd.html in the same column: padding 24, gap 16, aligned to the start. */
  function culmPage(): string {
    const site = emptySite('Ada', look)
    const root = site.pages[0].root
    root.style = { base: { padding: 24, gap: 16, align: 'start' } }
    root.children = COMPOSITIONS.map((c, i) => {
      const r = insertBlock(registry, 'shadcn.kbd', c.look, `k${i + 1}`)
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      let node = r.root
      for (const [key, value] of Object.entries(c.labels)) {
        const s = applySetting(registry, node, key, value)
        assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
        node = s.root
      }
      return node
    })
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }
  for (const [i, c] of COMPOSITIONS.entries()) {
    test(`${style} shadcn.kbd ${c.name} matches shadcn in every cell`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference, culm: culmPage(), selector: nth(i + 1), states: ['rest'] })
      assert.equal(cells.length, 6) // 3 widths x 2 schemes
      assert.deepEqual(fails(cells, (cell) => gap(c.look, cell), `${style} kbd ${c.name}`), [])
    })
  }
}

// ---------- the text controls: input, textarea, native-select, field, label ----------
type ControlCell = { name: string; n: number; settings: [string, string | boolean][]; states: State[]; box?: boolean }
const ALL3: State[] = ['rest', 'hover', 'focus-visible']
// the browser outline and the caret are removed from both pages (outline-none: SOURCE.md, Gaps); the caret blink must not decide a cell
const CONTROL_CSS = '*:focus-visible{outline:none!important}*{caret-color:transparent!important}'

/** The shared body of the text-control suites: the cells of the New York page (same order), a form of the kit's blocks with `centreMaxWidth` on (only then do a field's height and padding reach its control: no-centre.spec.ts),
 * and the gate on each cell against the style's reference page. `gap(cell.name, c)` is the pinned count of a gap cell. */
export function controlSuite(
  style: StyleName,
  o: {
    block: string
    page: string
    look: string
    cells: ControlCell[]
    /** the control a cell measures (and focuses) */
    selector: (n: number) => string
    /** for field: the whole field (label and control) */
    boxSelector?: (n: number) => string
    refCss?: string
    culmCss?: string
    gap?: Gap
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
  function control(id: string, settings: [string, string | boolean][]): Node {
    const r = insertBlock(registry, o.block, o.look, id)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let root = r.root
    for (const [k, v] of settings) {
      const s = applySetting(registry, root, k, v)
      assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
      root = s.root
    }
    return root
  }
  /** The cells in a form: a field only compiles inside one. A composition with no text carries a blank placeholder, so the control draws nothing but its box. */
  function culmPage(): string {
    const site = emptySite('Ada', look)
    site.centreMaxWidth = true
    const root = site.pages[0].root
    root.style = { base: { padding: 24 } }
    const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
    assert.ok(f.ok)
    f.root.style = { base: { gap: 16 } }
    // one control per page position: a cell that measures the whole field (`box`) shares its position with the control's cell
    f.root.children = o.cells.filter((c, i) => o.cells.findIndex((d) => d.n === c.n) === i).map((c) => control(`c${c.n}`, c.settings))
    root.children = [f.root]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }
  const withCss = (html: string, css = '') => html.replace('</head>', `<style>${CONTROL_CSS}${css}</style></head>`)
  for (const c of o.cells)
    test(`${style} ${o.block} ${c.name} matches shadcn in ${c.states.length === 1 ? 'its rest cell' : 'every cell'}`, { timeout: 240_000 }, async (t) => {
      const cells = await gate({ reference: withCss(reference, (o.refCss ?? '') + (c.box ? '[data-slot=field]{gap:4px!important}' : '')), culm: withCss(culmPage(), o.culmCss), selector: (c.box ? o.boxSelector! : o.selector)(c.n), states: c.states })
      assert.equal(cells.length, 6 * c.states.length) // 3 widths x 2 schemes x states
      t.diagnostic(cells.map((x) => `${x.width} ${x.scheme} ${x.state}: ${x.over}`).join(', '))
      assert.deepEqual(fails(cells, (x) => gap(c.name, x), `${style} ${o.block} ${c.name}`), [])
    })
}

const BLANK: [string, string][] = [['placeholder', ' ']]
const inForm = (tag: string, n: number) => `main > div > ${tag}:nth-child(${n}), main form > label:nth-child(${n + 2}) > ${tag}`

export function inputSuite(style: StyleName, opts: { gap?: Gap; todos?: string[] } = {}) {
  // input.html: children 1 rest, 2 disabled, 3 aria-invalid, 4 type=number, 5 placeholder="Email", 6 type=date
  controlSuite(style, {
    block: 'shadcn.input',
    page: 'input',
    look: 'default',
    cells: [
      { name: 'rest', n: 1, settings: BLANK, states: ALL3 },
      { name: 'disabled', n: 2, settings: [...BLANK, ['disabled', true]], states: ['rest'] },
      { name: 'invalid', n: 3, settings: [...BLANK, ['invalid', true]], states: ALL3 },
      { name: 'number', n: 4, settings: [...BLANK, ['type', 'number']], states: ALL3 },
      { name: 'placeholder', n: 5, settings: [['placeholder', 'Email']], states: ALL3 },
      { name: 'date', n: 6, settings: [...BLANK, ['type', 'date']], states: ALL3 },
    ],
    selector: (n) => inForm('input', n),
    ...opts,
  })
}

export function textareaSuite(style: StyleName, opts: { gap?: Gap; todos?: string[] } = {}) {
  // textarea.html: children 1 rest, 2 disabled, 3 aria-invalid, 4 placeholder="Message". A core textarea has rows=3, 90 px at its 24 px line under the 64 px minimum (SOURCE.md, Gaps: textarea-rows): the Culm page pins its height to 64 so the cells measure the box, the fill and the ring.
  controlSuite(style, {
    block: 'shadcn.textarea',
    page: 'textarea',
    look: 'default',
    cells: [
      { name: 'rest', n: 1, settings: BLANK, states: ALL3 },
      { name: 'disabled', n: 2, settings: [...BLANK, ['disabled', true]], states: ['rest'] },
      { name: 'invalid', n: 3, settings: [...BLANK, ['invalid', true]], states: ALL3 },
      { name: 'placeholder', n: 4, settings: [['placeholder', 'Message']], states: ALL3 },
    ],
    selector: (n) => inForm('textarea', n),
    culmCss: 'form textarea{height:64px!important}',
    ...opts,
  })
}

export function nativeSelectSuite(style: StyleName, opts: { gap?: Gap; todos?: string[] } = {}) {
  // native-select.html: children 1 rest, 2 data-size=sm, 3 disabled, 4 aria-invalid, 5 the first option reads "Choose one". The reference's chevron is hidden and the Culm select's browser arrow removed (gap select-chevron).
  const BL: [string, string][] = [['placeholder', ' '], ['label', '']] // no label text: its glyphs would fall in the gate's 6 px clip above the control
  controlSuite(style, {
    block: 'shadcn.native-select',
    page: 'native-select',
    look: 'default',
    cells: [
      { name: 'rest', n: 1, settings: BL, states: ALL3 },
      { name: 'small', n: 2, settings: [...BL, ['size', 'sm']], states: ALL3 },
      { name: 'disabled', n: 3, settings: [...BL, ['disabled', true]], states: ['rest'] },
      { name: 'invalid', n: 4, settings: [...BL, ['invalid', true]], states: ALL3 },
      { name: 'choose-one', n: 5, settings: [['placeholder', 'Choose one'], ['label', '']], states: ALL3 },
    ],
    selector: (n) => `main > div > div:nth-child(${n}) > select, main form > label:nth-child(${n + 2}) > select`,
    refCss: '[data-slot=native-select-icon]{display:none!important}',
    culmCss: 'select{appearance:none!important}',
    ...opts,
  })
}

export function fieldSuite(style: StyleName, opts: { gap?: Gap; todos?: string[] } = {}) {
  // field.html: children 1 rest, 2 disabled, 3 invalid. `control` is its input, the element Tab reaches; `whole` is the label and the control, with the reference's gap set to core's fixed 4 px (gap field-label-gap).
  controlSuite(style, {
    block: 'shadcn.field',
    page: 'field',
    look: 'text',
    cells: [
      { name: 'rest', n: 1, settings: BLANK, states: ALL3 },
      { name: 'rest whole', n: 1, settings: BLANK, states: ['rest'], box: true },
      { name: 'disabled', n: 2, settings: [...BLANK, ['disabled', true]], states: ['rest'] },
      { name: 'disabled whole', n: 2, settings: [...BLANK, ['disabled', true]], states: ['rest'], box: true },
      { name: 'invalid', n: 3, settings: [...BLANK, ['invalid', true]], states: ALL3 },
      { name: 'invalid whole', n: 3, settings: [...BLANK, ['invalid', true]], states: ['rest'], box: true },
    ],
    selector: (n) => `main > div > div:nth-child(${n}) > input, main form > label:nth-child(${n + 2}) > input`,
    boxSelector: (n) => `main > div > div:nth-child(${n}), main form > label:nth-child(${n + 2})`,
    ...opts,
  })
}

export function labelSuite(style: StyleName, opts: { gap?: Gap; todos?: string[] } = {}) {
  for (const t of opts.todos ?? []) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  let reference: string
  before(async () => {
    reference = await refPage(style, 'label')
  })
  // label.html: label 1, a disabled sr-only peer, label 2 (faded by peer-disabled)
  const sel = (n: number) => `main > div > label:nth-of-type(${n}), main > div > p:nth-of-type(${n})`
  const label = (id: string, disabled: boolean): Node => {
    const r = insertBlock(registry, 'shadcn.label', 'default', id)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    const s = applySetting(registry, r.root, 'disabled', disabled)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    return s.root
  }
  const culmPage = () => {
    const site = emptySite('Ada', look)
    const root = site.pages[0].root
    root.style = { base: { padding: 24, gap: 16 } }
    root.children = [label('l1', false), label('l2', true)]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }
  for (const [i, name] of [[1, 'rest'], [2, 'disabled (peer-disabled:opacity-50)']] as const)
    test(`${style} shadcn.label ${name} matches shadcn in every cell`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference, culm: culmPage(), selector: sel(i), states: ['rest'] })
      assert.equal(cells.length, 6)
      assert.deepEqual(fails(cells, (c) => opts.gap?.(name, c), `${style} label ${name}`), [])
    })
}

export function accordionSuite(style: StyleName, opts: { gap?: Gap; todos?: string[] } = {}) {
  for (const t of opts.todos ?? []) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const gap = opts.gap ?? (() => undefined)
  let reference: string
  let page: string
  before(async () => {
    reference = await refPage(style, 'accordion')
    page = culmPage()
  })
  // accordion.html: 1 three closed items; 2 the second item open (single mode); 3 the first and third open (multiple mode). The Culm accordions take a group each: the first two share nothing, the third has none (items open independently).
  const GROUPS = ['g1', 'g2', '']
  const col = (n: number) => `main > div > :nth-child(${n})`
  const CLICK = [`${col(3)} > details:nth-child(1) > summary`, `${col(3)} > details:nth-child(3) > summary`]
  function culmPage(): string {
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
      return o.root as Node
    })
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }
  // the reference's trigger has `outline-none` and the kit's focus draws no outline of its own where it has a ring: both pages lose the browser's outline (SOURCE.md, Gaps: outline-none)
  const bare = noOutline
  // the theme defines the animate-accordion-* keyframes (a class with no rule fails the generator), so the static reference would play the open panel's slide at load and the first shot would catch it mid-way: the page is shot at its end state, which the animation ends in
  const still = (html: string) => html.replace('</head>', '<style>[data-slot=accordion-content]{animation:none!important}</style></head>')
  for (const [c, name] of [[1, 'three closed items'], [2, 'single mode: the second item open'], [3, 'multiple mode: the first and third open']] as const)
    test(`${style} shadcn.accordion ${name}: match shadcn at rest`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference: still(reference), culm: page, selector: col(c), states: ['rest'], click: CLICK })
      assert.equal(cells.length, 6)
      assert.deepEqual(fails(cells, (x) => gap(name, x), `${style} accordion ${name}`), [])
    })
  const it = (c: number, i: number) => `${col(c)} > :nth-child(${i})`
  const trigger = (c: number, i: number) => `${it(c, i)} :is(summary, button)`
  const ITEMS: [string, number, number][] = [
    ['closed item (all three closed)', 1, 1],
    ['open item (single mode)', 2, 2],
    ['closed item beside the open one (single mode)', 2, 1],
    ['open first item (multiple mode)', 3, 1],
    ['closed middle item (multiple mode)', 3, 2],
    ['open last item, no border (multiple mode)', 3, 3],
  ]
  for (const [name, c, i] of ITEMS)
    test(`${style} shadcn.accordion ${name}: rest, hover and focus-visible on the trigger`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference: bare(still(reference)), culm: bare(page), selector: it(c, i), focus: trigger(c, i), states: ['rest', 'hover', 'focus-visible'], click: CLICK })
      assert.equal(cells.length, 18)
      assert.deepEqual(fails(cells, (x) => gap(name, x), `${style} accordion ${name}`), [])
    })
}

// ---------- the table, and the text parts of a Field (field-text, field-separator) ----------
const insertOk = (registry: ReturnType<typeof createRegistry>, block: string, lookId: string, id: string, text?: string): Node => {
  const r = insertBlock(registry, block, lookId, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  if (text === undefined) return r.root
  const s = applySetting(registry, r.root, 'text', text)
  assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
  return s.root
}

/** table.html: 1 a header and three rows, 2 the same with a caption and a footer, 3 the first with its second row selected. The hover cell is the second row of child 1. `gap`: pinned cells (none for Nova and Rhea: the table is New York's). */
export function tableSuite(style: StyleName, opts: { gap?: Gap; todos?: string[] } = {}) {
  for (const t of opts.todos ?? []) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const gap = opts.gap ?? (() => undefined)
  const COMPOSITIONS: { name: string; look: string; selected?: string }[] = [
    { name: 'header and three rows', look: 'simple' },
    { name: 'with a footer and a caption', look: 'full' },
    { name: 'with the second row selected', look: 'simple', selected: '2' },
  ]
  let reference: string
  before(async () => {
    reference = await refPage(style, 'table')
  })
  const culmPage = (drop?: (n: Node) => void): string => {
    const site = emptySite('Ada', look)
    const root = site.pages[0].root
    root.style = { base: { padding: 24, gap: 16, align: 'start' } }
    root.children = COMPOSITIONS.map((c, i) => {
      let n = insertOk(registry, 'shadcn.table', c.look, `tb${i + 1}`)
      if (c.selected) {
        const s = applySetting(registry, n, 'selected', c.selected)
        assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
        n = s.root
      }
      if (i === 0) drop?.(n)
      return n
    })
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }
  for (const [i, c] of COMPOSITIONS.entries())
    test(`${style} shadcn.table ${c.name} matches shadcn in every cell, the second row hovered`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference, culm: culmPage(), selector: nth(i + 1), states: ['rest', 'hover'] })
      assert.equal(cells.length, 12) // 3 widths x 2 schemes x 2 states
      assert.deepEqual(fails(cells, (x) => gap(c.name, x), `${style} table ${c.name}`), [])
    })
  // the hover layer is what the hover cells compare: without it on the second row the hover cells are over the gate (the rest cells stay exact)
  test(`${style} shadcn.table: the row hover is in the pixels (without it the hover cells are over the gate)`, { timeout: 180_000 }, async () => {
    const cells = await gate({ reference, culm: culmPage((n) => delete n.children![0].children![1].style!.hover), selector: nth(1), states: ['rest', 'hover'] })
    assert.ok(cells.filter((x) => x.state === 'rest').every((x) => x.over <= MAX_OVER), 'rest')
    assert.ok(cells.filter((x) => x.state === 'hover').every((x) => x.over > MAX_OVER), 'hover')
  })
}

// the page of the text parts: a flex-col wrapper per cell (gap 0, as the reference's), or the part itself
const wrap = (id: string, ...kids: Node[]): Node => ({ id, kind: 'column', name: 'Wrap', slot: {}, style: { base: { gap: 0 } }, children: kids })
const textPage = (registry: ReturnType<typeof createRegistry>, look: Parameters<typeof emptySite>[1], cells: Node[], gap: number): string => {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap } }
  root.children = cells
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

/** field-text.html: 1 a legend and a title, 2 a legend (label) and a title, 3 a title, 4 a description, 5 a legend and a description, 6 a description and a title, 7 an error. */
export function fieldTextSuite(style: StyleName, opts: { gap?: Gap; todos?: string[] } = {}) {
  for (const t of opts.todos ?? []) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const gap = opts.gap ?? (() => undefined)
  const p = (id: string, lk: string, text?: string) => insertOk(registry, 'shadcn.field-text', lk, id, text)
  const CELLS: [string, () => Node][] = [
    ['legend and a title', () => wrap('c1', p('c1a', 'legend', 'Address'), p('c1b', 'title', 'Street'))],
    ['legend (label variant) and a title', () => wrap('c2', p('c2a', 'legend-label', 'Address'), p('c2b', 'title', 'Street'))],
    ['title', () => wrap('c3', p('c3a', 'title', 'Notifications'))],
    ['description', () => wrap('c4', p('c4a', 'description'))],
    ['description after a legend', () => wrap('c5', p('c5a', 'legend', 'Address'), p('c5b', 'description-after-legend'))],
    ['description above a control (second to last)', () => wrap('c6', p('c6a', 'description-above-control'), p('c6b', 'title', 'Notifications'))],
    ['error', () => p('c7', 'error')],
  ]
  let reference: string
  let page: string
  before(async () => {
    reference = await refPage(style, 'field-text')
    page = textPage(registry, look, CELLS.map(([, make]) => make()), 16)
  })
  for (const [i, [name]] of CELLS.entries())
    test(`${style} shadcn.field-text ${name} matches shadcn in every cell`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference, culm: page, selector: nth(i + 1), states: ['rest'] })
      assert.equal(cells.length, 6) // 3 widths x 2 schemes
      assert.deepEqual(fails(cells, (x) => gap(name, x), `${style} field-text ${name}`), [])
    })
}

/** field-separator.html: 1 a group of two titles with a plain separator, 2 the same with content. The group is the style's FieldGroup gap (`groupGap`: field-layout is not converted, so the page makes its own column). */
export function fieldSeparatorSuite(style: StyleName, opts: { groupGap: number; gap?: Gap; todos?: string[] }) {
  for (const t of opts.todos ?? []) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const gap = opts.gap ?? (() => undefined)
  const group = (n: number, lk: string): Node => ({
    id: `g${n}`,
    kind: 'column',
    name: 'Group',
    slot: {},
    style: { base: { gap: opts.groupGap } },
    children: [insertOk(registry, 'shadcn.field-text', 'title', `g${n}a`, 'First'), insertOk(registry, 'shadcn.field-separator', lk, `g${n}b`), insertOk(registry, 'shadcn.field-text', 'title', `g${n}c`, 'Second')],
  })
  const CELLS: [string, string][] = [['a plain separator between two titles', 'line'], ['a separator with content between two titles', 'with-content']]
  let reference: string
  let page: string
  before(async () => {
    reference = await refPage(style, 'field-separator')
    page = textPage(registry, look, CELLS.map(([, lk], i) => group(i + 1, lk)), 24)
  })
  for (const [i, [name]] of CELLS.entries())
    test(`${style} shadcn.field-separator ${name} matches shadcn in every cell`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference, culm: page, selector: nth(i + 1), states: ['rest'] })
      assert.equal(cells.length, 6)
      assert.deepEqual(fails(cells, (x) => gap(name, x), `${style} field-separator ${name}`), [])
    })
}

/** typography.html, typography-body.html, typography-text.html and typography-run.html: New York's four pages, copied to the style (the examples' classes are the same in every style). */
export function typographySuite(style: StyleName, opts: { gap?: Gap; todos?: string[] } = {}) {
  for (const t of opts.todos ?? []) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const gap = opts.gap ?? (() => undefined)
  const block = (id: string, lookId: string, settings: [string, string][] = []): Node => {
    let n = insertOk(registry, 'shadcn.typography', lookId, id)
    for (const [k, v] of settings) {
      const s = applySetting(registry, n, k, v)
      assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
      n = s.root
    }
    return n
  }
  // the page of a reference file: a column with padding 24 and gap 16, one child per example
  const culmPage = (kids: Node[][]): string => {
    const site = emptySite('Ada', look)
    const root = site.pages[0].root
    root.style = { base: { padding: 24, gap: 16 } }
    root.children = kids.map((blocks, i) => (blocks.length === 1 ? blocks[0] : { id: `h${i}`, kind: 'box', name: 'Wrap', slot: {}, children: blocks }))
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }
  const PAGES: { file: string; names: string[]; kids: () => Node[][] }[] = [
    { file: 'typography', names: ['h1', 'h2', 'h3', 'h4'], kids: () => ['h1', 'h2', 'h3', 'h4'].map((l) => [block(`t${l}`, l)]) },
    { file: 'typography-body', names: ['p', 'blockquote', 'list', 'inline code'], kids: () => ['p', 'blockquote', 'list', 'code'].map((l) => [block(`t${l}`, l)]) },
    {
      file: 'typography-text',
      names: ['lead', 'large', 'small', 'muted', 'table', 'p after a paragraph'],
      kids: () => [
        ...['lead', 'large', 'small', 'muted', 'table'].map((l) => [block(`t${l}`, l)]),
        [block('tp1', 'p', [['text', 'The king, seeing how much happier his subjects were, realized the error of his ways and repealed the joke tax.']]), block('tp2', 'p', [['text', 'The moral of the story is: never underestimate the power of a good laugh and always be careful of bad ideas.'], ['spaced', 'yes']])],
      ],
    },
    { file: 'typography-run', names: ['a paragraph with inline code'], kids: () => [[block('tw', 'p-with-code')]] },
  ]
  for (const p of PAGES) {
    let reference: string
    let page: string
    before(async () => {
      reference = await refPage(style, p.file)
      page = culmPage(p.kids())
    })
    for (const [i, name] of p.names.entries()) {
      // the second paragraph of the last child is the clip of the `spaced` composition
      const selector = name === 'p after a paragraph' ? `${nth(i + 1)} > :nth-child(2)` : nth(i + 1)
      test(`${style} shadcn.typography ${name} matches shadcn in every cell`, { timeout: 180_000 }, async () => {
        const cells = await gate({ reference, culm: page, selector, states: ['rest'] })
        assert.equal(cells.length, 6) // 3 widths x 2 schemes
        assert.deepEqual(fails(cells, (x) => gap(name, x), `${style} typography ${name}`), [])
      })
    }
  }
}

// ---------- compositions of one block against the style's page (empty, item, collapsible, pagination, button-group) ----------
export type Composition = {
  name: string
  look: string
  set?: [string, string][]
  /** a change to the inserted tree after `set` (a node no setting reaches) */
  edit?: (n: Node) => void
  /** selectors below the page's column that a real click opens first (the collapsible's trigger), on both pages */
  click?: string[]
  /** the gate's view is 900 px tall: a cell that ends below it at 390 px (a tall cell after two tall ones) is shot on pages that hold only that cell, on both sides */
  alone?: boolean
  /** parts inside the cell shot alone, in the states named (a button's hover and focus); the selector is below the cell */
  parts?: { name: string; sel: string; states: State[] }[]
}
/** The cells of `<page>.html` in the style, in the page's order, each one inserted in `look` with `set` applied, in a column of padding 24 and gap 16 (`column` adds to it). Every cell is shot at rest; `parts` are shot alone in their states.
 * `gap(label, cell)` is the pinned count of a cell core cannot draw (a gap, with its test.todo): the label is the cell's name, or `<cell> <part>`. `visibleOnly` is for pagination (STYLES.md): a part that is hidden at some widths is removed. */
export function compositionSuite(
  style: StyleName,
  o: { block: string; page: string; cells: Composition[]; column?: Record<string, unknown>; gap?: (label: string, cell: Cell) => Pin; todos?: string[]; photo?: boolean; visibleOnly?: boolean; reference?: (html: string) => string },
) {
  for (const t of o.todos ?? []) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const gap = o.gap ?? (() => undefined)
  const swap = (html: string) => (o.photo ? html.replaceAll('https://photo.test/p.png', PHOTO) : html)
  const only = (html: string) =>
    o.visibleOnly ? html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '').replace('</body>', '<script>document.querySelectorAll("a").forEach((a) => { if (getComputedStyle(a).display === "none") a.remove() })</script></body>') : html
  let reference: string
  let page: string
  before(async () => {
    reference = await refPage(style, o.page)
    if (o.reference) reference = o.reference(reference)
    page = culmPage()
  })

  // the pages with one cell: every recipe writes one cell per line, each indented by four spaces
  const aloneReference = (i: number) => {
    let n = -1
    return reference.split('\n').filter((l) => !/^    </.test(l) || ++n === i).join('\n')
  }

  function culmPage(only?: number): string {
    const site = emptySite('Ada', look)
    const root = site.pages[0].root
    root.style = { base: { padding: 24, gap: 16, ...o.column } } as never
    root.children = o.cells.flatMap((c, i) => (only === undefined || only === i ? [[c, i] as const] : [])).map(([c, i]) => {
      const r = insertBlock(registry, o.block, c.look, `x${i + 1}`)
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      let n: Node = r.root
      for (const [k, v] of c.set ?? []) {
        const s = applySetting(registry, n, k, v)
        assert.ok(s.ok, `${o.block} ${c.name}: ${k}: ${s.ok ? '' : JSON.stringify(s.problems)}`)
        n = s.root
      }
      c.edit?.(n)
      return n
    })
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return swap(compiled.html)
  }

  for (const [i, c] of o.cells.entries()) {
    test(`${style} ${o.block} ${c.name} matches shadcn at rest in every cell`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference: c.alone ? aloneReference(i) : reference, culm: c.alone ? culmPage(i) : page, selector: nth(c.alone ? 1 : i + 1), states: ['rest'], click: c.click })
      assert.equal(cells.length, 6) // 3 widths x 2 schemes
      assert.deepEqual(fails(cells, (cell) => gap(c.name, cell), `${style} ${o.block} ${c.name}`), [])
    })
    for (const part of c.parts ?? [])
      test(`${style} ${o.block} ${c.name}: ${part.name} matches shadcn on ${part.states.join(', ')}`, { timeout: 240_000 }, async () => {
        const cells = await gate({ reference: noOutline(only(reference)), culm: noOutline(only(page)), selector: `${nth(i + 1)} ${part.sel}`, states: part.states, click: c.click })
        assert.equal(cells.length, 6 * part.states.length)
        assert.deepEqual(fails(cells, (cell) => gap(`${c.name} ${part.name}`, cell), `${style} ${o.block} ${c.name} ${part.name}`), [])
      })
  }
  return { culmPage, registry, pages: () => ({ reference, page }) }
}
