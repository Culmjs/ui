import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { PHOTO } from './photo.ts'
import { buildReference, compare, gate, MAX_OVER, openPage, type Cell, type State } from '@culmjs/ui-base'
import { invalidKept } from './pins.ts'

// The exact specs of a style other than New York: the kit's build for the style against the style's reference page (packages/base/gate/reference/shadcn-<style>/),
// the same cells, widths and limit as the New York specs (exact-button.spec.ts, exact-card.spec.ts). One thin spec file per style and block calls these.
const REF = (style: string) => new URL(`../../base/gate/reference/${style === 'new-york' ? 'shadcn' : `shadcn-${style}`}/`, import.meta.url)
export const refPage = (style: string, name: string) => buildReference(readFileSync(new URL(`${name}.html`, REF(style)), 'utf8'), readFileSync(new URL('theme.css', REF(style)), 'utf8'))

const VARIANTS = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link']
const SIZES = ['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg']
// button.html: children 1-6 are the variants at size default, 7-14 the sizes at variant default
export const nth = (n: number) => `main > div > :nth-child(${n})`
/** A gap cell is pinned: the pixels over measured when the gap was recorded. It fails above `max(MAX_OVER, pinned + PIN_SLACK)`, so a regression in a gap cell fails and the gap stays recorded. A cell with no pin fails above MAX_OVER. */
export const PIN_SLACK = 10
export type Pin = number | undefined
/** `CULM_PINS=1` prints every cell over the limit, and every pinned cell, as `PIN <label> <state> <scheme> <width> <over> pinned=<pin>`: how the pins are measured (STYLES.md). */
export const fails = (cells: Cell[], pin: (c: Cell) => Pin = () => undefined, label = '') =>
  cells.flatMap((c) => {
    const pinned = pin(c)
    if (process.env.CULM_PINS && (c.over > MAX_OVER || pinned !== undefined)) console.log(`PIN ${label} ${c.state} ${c.scheme} ${c.width} ${c.over} pinned=${pinned ?? ''}`)
    const limit = pinned === undefined ? MAX_OVER : Math.max(MAX_OVER, pinned + PIN_SLACK)
    return c.over > limit ? [`${c.width}px ${c.scheme} ${c.state}: ${c.over} px over${pinned === undefined ? '' : ` (pinned ${pinned}, limit ${limit})`}`] : []
  })
/** `gap(variant, cell)`: the pinned count of a cell core cannot draw in this style, or `undefined` for a cell that must be exact. */
export type Gap = (variant: string, cell: Cell) => Pin
/** A pin table by variant, then state, then scheme: `pinsOf({ default: { 'focus-visible': { light: 42, dark: 48 } } })` is a `Gap`. */
export type PinTable = Record<string, Partial<Record<State, { light: number; dark: number }>>>
export const pinsOf = (table: PinTable): Gap => (variant, c) => table[variant]?.[c.state]?.[c.scheme]

// The pages' carets are hidden: the blink must not decide a cell. Outlines are compared as the pages draw them.
export const noCaret = (html: string) => html.replace('</head>', '<style>*{caret-color:transparent!important}</style></head>')
/**
 * For the focus cells of a plain link, on the Culm page. Its outline is `auto`, and Chrome draws that ring by the page's colour scheme:
 * the Culm page declares `color-scheme: dark`, the reference declares none. Under one scheme the two outlines are compared; as each
 * page draws them, the dark ring differs (gap link-focus-dark). The kit's page is the true one: ui.shadcn.com declares
 * `color-scheme: dark` and draws the same faint ring (measured on the live login-01, 2026-12-27); the reference pages should declare it too.
 */
export const lightScheme = (html: string) => html.replace('</head>', '<style>*{color-scheme:light!important}</style></head>')
// Also no :focus-visible outline on either page: the accordion only, where Rhea keeps the browser's line on its trigger.
export const noOutline = (html: string) => html.replace('</head>', '<style>*:focus-visible{outline:none!important}*{caret-color:transparent!important}</style></head>')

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
  const bare = noCaret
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
    test(`${style} shadcn.button ${variant} focus ring and border match shadcn`, { timeout: 180_000 }, async () => {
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
// the caret is removed from both pages: its blink must not decide a cell
const CONTROL_CSS = '*{caret-color:transparent!important}'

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
      const cells = await gate({ reference: withCss(reference, o.refCss ?? ''), culm: withCss(culmPage(), (o.culmCss ?? '') + invalidKept(style, c.settings)), selector: (c.box ? o.boxSelector! : o.selector)(c.n), states: c.states })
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
  // native-select.html: children 1 rest, 2 data-size=sm, 3 disabled, 4 aria-invalid, 5 the first option reads "Choose one".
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
    selector: (n) => `main > div > div:nth-child(${n}) > select, main form > label:nth-child(${n + 2}) > span > select`,
    ...opts,
  })
}

export function fieldSuite(style: StyleName, opts: { gap?: Gap; todos?: string[] } = {}) {
  // field.html: children 1 rest, 2 disabled, 3 invalid. `control` is its input, the element Tab reaches; `whole` is the label and the control, as rendered (the label gap is the style's own).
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
  // rhea keeps the browser's outline on its trigger (a deliberate difference) and draws no ring, so its cells compare the box only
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

// ---------- the content blocks: progress, separator, skeleton, spinner, marker ----------
type Setting = [string, string | number | boolean]
export type Item = {
  lightScheme?: boolean
  name: string
  look?: string
  settings?: Setting[]
  /** the element the gate measures; the item's position in the column by default */
  selector?: string
  states?: State[]
  /** seek every animation to this time on both pages (the references play theirs) */
  pause?: number
}

/** The shared body of the content suites: the items of the style's reference page (same order) as blocks in a column (padding 24, gap 16), and the gate on each against the page.
 * `children` lays the built blocks out when the page holds more than the blocks (separator's row). It returns what the extra tests of a spec need. */
export function contentSuite(
  style: StyleName,
  o: { block: string; page: string; items: Item[]; align?: 'start'; children?: (nodes: Node[]) => Node[]; gap?: Gap; todos?: string[] },
) {
  for (const t of o.todos ?? []) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const gap = o.gap ?? (() => undefined)
  let reference = ''
  before(async () => {
    reference = await refPage(style, o.page)
  })
  /** The Culm page: `looks` replaces the look of items by position (the still looks of a motion block). */
  function culmPage(looks: Record<number, string> = {}): string {
    const site = emptySite('Ada', look)
    const root = site.pages[0].root
    root.style = { base: { padding: 24, gap: 16, ...(o.align ? { align: o.align } : {}) } }
    const nodes = o.items.map((item, i) => {
      const r = insertBlock(registry, o.block, looks[i] ?? item.look ?? 'default', `b${i + 1}`)
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      let node = r.root
      for (const [key, value] of item.settings ?? []) {
        const s = applySetting(registry, node, key, value)
        assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
        node = s.root
      }
      return node
    })
    root.children = o.children ? o.children(nodes) : nodes
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }
  for (const [i, item] of o.items.entries()) {
    const states = item.states ?? (['rest'] as State[])
    test(`${style} ${o.block} ${item.name} matches shadcn in ${states.length === 1 ? `its ${states[0]} cell` : 'every cell'}`, { timeout: 180_000 }, async (t) => {
      const cells = await gate({ reference, culm: item.lightScheme ? lightScheme(culmPage()) : culmPage(), selector: item.selector ?? nth(i + 1), states, pause: item.pause })
      assert.equal(cells.length, 6 * states.length) // 3 widths x 2 schemes x states
      t.diagnostic(cells.map((x) => `${x.width} ${x.scheme} ${x.state}: ${x.over}`).join(', '))
      assert.deepEqual(fails(cells, (x) => gap(item.name, x), `${style} ${o.block} ${item.name}`), [])
    })
  }
  return { culmPage, reference: () => reference, registry, look, gap }
}

/** The gate on every item of a suite at each of `pauses` (ms into the animation, on both pages), the way the New York specs of the loops do: a frame the Culm page and the reference must agree on. */
function atPauses(style: StyleName, label: string, s: ReturnType<typeof contentSuite>, items: Item[], pauses: number[], gap: Gap = () => undefined) {
  for (const pause of pauses)
    test(`${style} ${label} ${pause} ms into the animation matches shadcn in every cell`, { timeout: 240_000 }, async (t) => {
      const counts: string[] = []
      for (const [i, item] of items.entries()) {
        const cells = await gate({ reference: s.reference(), culm: s.culmPage(), selector: nth(i + 1), states: ['rest'], pause })
        counts.push(`${item.name}: ${cells.map((x) => `${x.width} ${x.scheme} ${x.over}`).join(', ')}`)
        assert.deepEqual(fails(cells, (x) => gap(item.name, x), `${style} ${label} ${item.name}`), [], item.name)
      }
      t.diagnostic(counts.join(' | '))
    })
}

/** Nova's and Rhea's ProgressValue is `tabular-nums`, which core cannot say (gap progress-tabular-nums): the labelled form's digits are spaced differently, 37 px over in light and 38 in dark at every width (measured on both styles). */
export const PROGRESS_GAP = pinsOf({ 'labelled form at 70': { rest: { light: 37, dark: 38 } } })

export function progressSuite(style: StyleName, opts: { gap?: Gap; todos?: string[] } = {}) {
  // progress.html: children 1-3 are value 0, 33 and 100 (Base's indicator is `width: N%`), 4 is the labelled form at 70 (ProgressLabel, ProgressValue, the track wrapped under them)
  // The default look grows on load (500 ms of wait, then 150 ms) and the gate shoots about 400 ms after the load, before the motion ends: `pause: 650` seeks every animation to its end on the Culm page (the reference has none).
  const END = 650
  const items: Item[] = [
    ...[0, 33, 100].map((v) => ({ name: `value ${v}`, look: 'default', settings: [['value', v]] as Setting[], pause: END })),
    { name: 'labelled form at 70', look: 'static', settings: [['value', 70], ['valueText', '70%'], ['label', 'Progress']] as Setting[] },
  ]
  const s = contentSuite(style, { block: 'shadcn.progress', page: 'progress', items, gap: opts.gap, todos: opts.todos })
  // the still look is the same bar with no motion: every value, as shot
  for (const [i, v] of [0, 33, 100].entries())
    test(`${style} shadcn.progress still value ${v} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
      const cells = await gate({ reference: s.reference(), culm: s.culmPage({ 0: 'still', 1: 'still', 2: 'still' }), selector: nth(i + 1), states: ['rest'] })
      t.diagnostic(cells.map((x) => `${x.width} ${x.scheme}: ${x.over}`).join(', '))
      assert.deepEqual(fails(cells, (x) => s.gap(`value ${v}`, x), `${style} progress still ${v}`), [])
    })
  // the proof that the whole gap is the digits: with `tabular-nums` switched off on the reference's value the labelled form is exact
  test(`${style} shadcn.progress labelled form with tabular-nums off on the reference matches shadcn in every cell`, { timeout: 180_000 }, async () => {
    const plain = s.reference().replace('</head>', '<style>[data-slot=progress-value]{font-variant-numeric:normal!important}</style></head>')
    const cells = await gate({ reference: plain, culm: s.culmPage(), selector: nth(4), states: ['rest'] })
    assert.deepEqual(fails(cells), [])
  })
  // a guard that the motion is really there: seeked to its first frame (pause 0) the fill shows 13/66 of its width, so the 100 bar is far over the gate
  test(`${style} shadcn.progress default at its first frame is over the gate: the fill starts at 13/66`, { timeout: 180_000 }, async () => {
    const cells = await gate({ reference: s.reference(), culm: s.culmPage(), selector: nth(3), states: ['rest'], pause: 0 })
    assert.ok(cells.every((c) => c.over > MAX_OVER), cells.map((c) => c.over).join(' '))
  })
}

export function separatorSuite(style: StyleName, opts: { gap?: Gap; todos?: string[] } = {}) {
  // separator.html: child 1 is a horizontal separator; child 2 is a 20 px row of "Blog", a vertical separator and "Docs"
  const word = (id: string, text: string): Node => ({ id, kind: 'text', name: 'Word', slot: {}, props: { level: 'span', runs: [{ text }] }, style: { base: { size: 14, lineHeight: 20 / 14 } } })
  contentSuite(style, {
    block: 'shadcn.separator',
    page: 'separator',
    items: [
      { name: 'horizontal', settings: [['orientation', 'horizontal']] },
      { name: 'vertical', settings: [['orientation', 'vertical']], selector: nth(2) + ' > :nth-child(2)' },
    ],
    // the row is h-5 with gap 16, centred
    children: (n) => [n[0], { id: 'rw', kind: 'row', name: 'Row', slot: {}, style: { base: { height: { n: 20, unit: 'px' }, align: 'center', gap: 16 }, phone: { direction: 'row' } }, children: [word('w1', 'Blog'), n[1], word('w2', 'Docs')] }],
    ...opts,
  })
}

export function skeletonSuite(style: StyleName, opts: { gap?: Gap; todos?: string[] } = {}) {
  // skeleton.html: children 1-3 are the line, the circle and the card. pause 0: both pages are frozen on the first frame of animate-pulse (opacity 1), so this is the shape, size and colour.
  const items: Item[] = [{ name: 'line', look: 'line', pause: 0 }, { name: 'circle', look: 'circle', pause: 0 }, { name: 'card', look: 'card', pause: 0 }]
  const s = contentSuite(style, { block: 'shadcn.skeleton', page: 'skeleton', items, align: 'start', gap: opts.gap, todos: opts.todos })
  // mid-cycle: the gate's pauseAnimations seeks Culm's css loop as well as shadcn's (the same 2 s and the same curve, so the figures agree at every time)
  atPauses(style, 'shadcn.skeleton', s, items, [500, 1000], s.gap)
  // the still look writes no motion (a surface takes it): the line at opacity 1 matches the reference's first frame, and is over the gate half a pulse on (the reference moved: the guard that the pause seeks shadcn's animation)
  test(`${style} shadcn.skeleton still matches shadcn's line on the first frame, and is over the gate at 1000 ms`, { timeout: 180_000 }, async () => {
    const first = await gate({ reference: s.reference(), culm: s.culmPage({ 0: 'still' }), selector: nth(1), states: ['rest'], pause: 0 })
    assert.deepEqual(fails(first, (x) => s.gap('line', x), `${style} skeleton still`), [])
    const half = await gate({ reference: s.reference(), culm: s.culmPage({ 0: 'still' }), selector: nth(1), states: ['rest'], pause: 1000 })
    assert.ok(half.every((x) => x.over > MAX_OVER), `the mid-cycle frame equals the first frame: ${half.map((x) => x.over)}`)
  })
}

export function spinnerSuite(style: StyleName, opts: { gap?: Gap; todos?: string[] } = {}) {
  // spinner.html: child 1 is the spinner in the text colour, child 2 the same in muted-foreground. pause 0: the first frame of animate-spin (0 degrees).
  const items: Item[] = [{ name: 'default', look: 'default', pause: 0 }, { name: 'muted', look: 'muted', pause: 0 }]
  const s = contentSuite(style, { block: 'shadcn.spinner', page: 'spinner', items, align: 'start', gap: opts.gap, todos: opts.todos })
  // a quarter and a half of a turn: the gate's pauseAnimations seeks Culm's css loop (`animate: 'spin'`, the rotate property) as well as shadcn's
  atPauses(style, 'shadcn.spinner', s, items, [250, 500], s.gap)
  // the still looks write no loop: drawn at 0 degrees they match the first frame, and a quarter turn on they do not
  test(`${style} shadcn.spinner still matches shadcn on the first frame, and is over the gate a quarter turn on`, { timeout: 180_000 }, async () => {
    const still = { 0: 'still', 1: 'still-muted' }
    const first = await gate({ reference: s.reference(), culm: s.culmPage(still), selector: nth(1), states: ['rest'], pause: 0 })
    assert.deepEqual(fails(first, (x) => s.gap('default', x), `${style} spinner still`), [])
    const quarter = await gate({ reference: s.reference(), culm: s.culmPage(still), selector: nth(1), states: ['rest'], pause: 250 })
    assert.ok(quarter.every((x) => x.over > MAX_OVER), `the quarter-turn frame equals the first frame: ${quarter.map((x) => x.over)}`)
  })
}

export function markerSuite(style: StyleName, opts: { gap?: Gap; todos?: string[] } = {}) {
  // marker.html: children 1-4 are the default, the default with an icon, the separator and the border variants; 5 is the default as an <a href> (the render form)
  // the <a> itself: in the reference it is the child, in Culm it sits in the block's wrapper
  const anchor = `main > div > a:nth-child(5), main > div > :nth-child(5) > a`
  contentSuite(style, {
    block: 'shadcn.marker',
    page: 'marker',
    items: [
      { name: 'default', look: 'default', settings: [['label', 'Today']] },
      { name: 'default with an icon', look: 'with-icon', settings: [['label', 'Today at 9:41']] },
      { name: 'separator', look: 'separator', settings: [['label', 'New messages']] },
      { name: 'border', look: 'border', settings: [['label', 'Yesterday']] },
      { name: 'link form', look: 'link', settings: [['linkLabel', 'Jump to latest']], selector: anchor, states: ['rest', 'hover'] },
      // the <a> has no outline-none: both pages draw the browser's outline in ring/50 (the base rule `* { outline-ring/50 }`)
      { name: 'link form focus', look: 'link', settings: [['linkLabel', 'Jump to latest']], selector: anchor, states: ['focus-visible'], lightScheme: true },
    ],
    ...opts,
  })
}

// ---------- the input group: input-group.html and input-group-blocks.html ----------
/** `gap(name, cell)`: the pinned count of a cell by its name (the names of the tests below), or `undefined`. */
export type NamedGap = (name: string, cell: Cell) => Pin
export function inputGroupSuite(style: StyleName, opts: { gap?: NamedGap; todos?: string[] } = {}) {
  for (const t of opts.todos ?? []) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const gap = opts.gap ?? (() => undefined)
  // input-group.html: children 1 addon at the start and input, 2 input and button at the end, 3 the first disabled, 4 the first invalid. input-group-blocks.html: 1 a block-start addon over an input, 2 an input over a block-end addon, 3 a group holding a textarea, 4 an icon addon and an input
  const box = (n: number) => `main > div > div:nth-of-type(${n}), main form > div:nth-of-type(${n})`
  const button = `main > div > div:nth-of-type(2) button, main form > div:nth-of-type(2) button`
  const GROUP = box(1)
  const INPUT = 'main > div > div:nth-of-type(1) input, main form > div:nth-of-type(1) input'
  let ref: string, blocks: string
  before(async () => {
    ;[ref, blocks] = await Promise.all([refPage(style, 'input-group'), refPage(style, 'input-group-blocks')])
  })
  function group(id: string, groupLook: string, settings: [string, string | boolean][] = []): Node {
    const r = insertBlock(registry, 'shadcn.input-group', groupLook, id)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let root = r.root
    for (const [k, v] of settings) {
      const s = applySetting(registry, root, k, v)
      assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
      root = s.root
    }
    return root
  }
  // the groups in a form on a page with `centreMaxWidth` (every `culm init` site has it): only then do a field's height and padding reach its control
  function culmPage(groups: Node[]): string {
    const site = emptySite('Ada', look)
    site.centreMaxWidth = true
    const root = site.pages[0].root
    root.style = { base: { padding: 24 } }
    const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
    assert.ok(f.ok)
    f.root.style = { base: { gap: 16 } }
    f.root.children = groups
    root.children = [f.root]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }
  const BLANK: [string, string][] = [['placeholder', ' ']]
  const mainPage = () => culmPage([group('g1', 'start', BLANK), group('g2', 'end', BLANK), group('g3', 'start', [...BLANK, ['disabled', true]]), group('g4', 'start', [...BLANK, ['invalid', true]])])
  const blocksPage = () => culmPage([group('g1', 'block-start'), group('g2', 'block-end'), group('g3', 'textarea'), group('g4', 'icon')])
  // the caret removed from both pages; the blocks page also hides the placeholders, so the gate measures the boxes (the font floor and the placeholder colour are the input gaps), and a core textarea has three rows (textarea-rows), so the Culm one is 64 px
  const CSS = 'input,textarea{caret-color:transparent!important}'
  const BLOCKS_CSS = `${CSS}input::placeholder,textarea::placeholder{color:transparent!important}`
  const withCss = (html: string, css: string) => html.replace('</head>', `<style>${css}</style></head>`)
  const run = (reference: string, culm: string, css: string, selector: string, states: State[], culmCss = '') => gate({ reference: withCss(reference, css), culm: withCss(culm, css + culmCss), selector, states })
  const CASES: [string, number, State[]][] = [
    ['start', 1, ['rest', 'hover']],
    ['end', 2, ['rest', 'hover']],
    ['disabled', 3, ['rest']],
    ['invalid', 4, ['rest']],
  ]
  for (const [name, n, states] of CASES)
    test(`${style} shadcn.input-group ${name} matches shadcn in ${states.length === 1 ? 'its rest cell' : 'every cell'}`, { timeout: 180_000 }, async (t) => {
      const cells = await run(ref, mainPage(), CSS, box(n), states)
      assert.equal(cells.length, 6 * states.length)
      t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
      assert.deepEqual(fails(cells, (c) => gap(name, c), `${style} input-group ${name}`), [])
    })
  test(`${style} shadcn.input-group button matches shadcn's InputGroupButton in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await run(ref, mainPage(), CSS, button, ['rest', 'hover', 'focus-visible'])
    assert.equal(cells.length, 18)
    t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
    assert.deepEqual(fails(cells, (c) => gap('button', c), `${style} input-group button`), [])
  })
  const BLOCK_CASES: [string, number][] = [['block-start', 1], ['block-end', 2], ['textarea', 3], ['icon', 4]]
  for (const [name, n] of BLOCK_CASES)
    test(`${style} shadcn.input-group ${name} (input-group-blocks.html) matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
      const cells = await run(blocks, blocksPage(), BLOCKS_CSS, box(n), ['rest', 'hover'], 'form textarea{height:64px!important}')
      assert.equal(cells.length, 12)
      t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
      assert.deepEqual(fails(cells, (c) => gap(name, c), `${style} input-group ${name}`), [])
    })

  // The group's ring when its input has focus: the gate focuses the element it clips, and a group cannot be focused, so this test focuses the input and clips the group.
  async function focusedGroup(): Promise<Cell[]> {
    const reference = withCss(ref, CSS)
    const culm = withCss(mainPage(), CSS)
    const dir = mkdtempSync(join(tmpdir(), 'culm-group-focus-'))
    writeFileSync(join(dir, 'reference.html'), reference)
    writeFileSync(join(dir, 'culm.html'), culm)
    const page = await openPage('about:blank', 1280, 900)
    const cells: Cell[] = []
    try {
      const shots = new Map<string, string>()
      for (const width of [1280, 834, 390]) {
        for (const file of ['reference', 'culm']) {
          await page.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false })
          await page.send('Page.navigate', { url: pathToFileURL(join(dir, `${file}.html`)).href })
          for (let i = 0; i < 200 && !(await page.eval<boolean>("document.readyState === 'complete'")); i++) await new Promise((r) => setTimeout(r, 25))
          for (const scheme of ['light', 'dark'] as const) {
            await page.setScheme(scheme)
            await page.eval('document.activeElement && document.activeElement.blur()')
            await page.focusVisible(INPUT)
            await new Promise((r) => setTimeout(r, 400))
            const r = await page.eval<{ x: number; y: number; w: number; h: number }>(`(() => { const b = document.querySelector(${JSON.stringify(GROUP)}).getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height } })()`)
            const x = Math.max(0, Math.floor(r.x) - 6)
            const y = Math.max(0, Math.floor(r.y) - 6)
            shots.set(`${width}|${file}|${scheme}`, await page.shot({ x, y, width: Math.ceil(r.x + r.w) + 6 - x, height: Math.ceil(r.y + r.h) + 6 - y }))
          }
        }
        for (const scheme of ['light', 'dark'] as const)
          cells.push({ width, scheme, state: 'focus-visible', over: (await compare(page, shots.get(`${width}|reference|${scheme}`)!, shots.get(`${width}|culm|${scheme}`)!)).over })
      }
    } finally {
      await page.close()
      rmSync(dir, { recursive: true, force: true })
    }
    return cells
  }
  test(`${style} shadcn.input-group with the input focused: the group takes its ring (border-ring and ring-3), as shadcn's has-[:focus-visible] does`, { timeout: 180_000 }, async (t) => {
    const cells = await focusedGroup()
    assert.equal(cells.length, 6)
    t.diagnostic(cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', '))
    assert.deepEqual(fails(cells, (c) => gap('group-focus', c), `${style} input-group group-focus`), [])
  })
}

// ---------- the form: its submit (button.html's first button) and a failed field with its error (form.html) ----------
export function formSuite(style: StyleName, opts: { gap?: NamedGap; todos?: string[]; errorGap: number } = { errorGap: 12 }) {
  for (const t of opts.todos ?? []) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const gap = opts.gap ?? (() => undefined)
  // shadcn's form.tsx is react-hook-form's context (FormItem is a grid, FormLabel a Label): it has no look of its own to measure. What the Culm form holds that is shadcn's is its submit button, `shadcn.button` default, and its fields (exact-field specs).
  const SUBMIT = 'main > div > button:nth-child(1), form button[type=submit]'
  const WHOLE = 'main > div > div:nth-child(1), main form > div'
  const ERROR = 'main > div > div > div[role=alert], main form > div > p'
  const CONTROL = 'main > div > div > input, main form input[name=email]'
  let button: string, failed: string
  before(async () => {
    ;[button, failed] = await Promise.all([refPage(style, 'button'), refPage(style, 'form')])
  })
  const bare = noCaret
  // The form with the submit alone in it: the fields above the submit are 59.25 px tall (a 19.25 px label, the style's gap and a 36 px control), which puts the submit on a fraction of a pixel and makes its clip a pixel taller than the reference's. The fields are the field block's, measured in the field specs; the layout between them is the form's own (a 12 px gap), which shadcn's form does not have.
  function submitPage(formLook: string): string {
    const site = emptySite('Ada', look)
    site.centreMaxWidth = true
    const root = site.pages[0].root
    root.style = { base: { padding: 24 } }
    const f = insertBlock(registry, 'shadcn.form', formLook, 'f1')
    assert.ok(f.ok, f.ok ? '' : JSON.stringify(f.problems))
    const s = applySetting(registry, f.root, 'submit', 'Button') // shadcn's button reads "Button"
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    const form = s.root
    if (formLook === 'contact') form.children = [form.children!.at(-1)!]
    else form.children = [{ ...form.children![0], children: [form.children![0].children!.at(-1)!] }]
    root.children = [form]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }
  function errorPage(): string {
    const site = emptySite('Ada', look)
    site.centreMaxWidth = true
    site.pages[0].root.style = { base: { padding: 24 } }
    const f = insertBlock(registry, 'shadcn.form', 'with-error', 'f1')
    assert.ok(f.ok, f.ok ? '' : JSON.stringify(f.problems))
    f.root.style = { base: { gap: 16 } }
    const wrapper = f.root.children![1]
    wrapper.children![0].props = { ...wrapper.children![0].props, placeholder: ' ' } // a blank placeholder so the control draws only its box
    f.root.children = [wrapper]
    site.pages[0].root.children = [f.root]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }
  const css = (html: string, extra = '') => html.replace('</head>', `<style>${CONTROL_CSS}${extra}</style></head>`)
  for (const formLook of ['contact', 'signup'])
    test(`${style} shadcn.form ${formLook}: the submit is ${style}'s default button in every cell, on a centreMaxWidth page`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference: bare(button), culm: bare(submitPage(formLook)), selector: SUBMIT, states: ['rest', 'hover', 'focus-visible'] })
      assert.equal(cells.length, 18) // 3 widths x 2 schemes x 3 states
      assert.deepEqual(fails(cells, (c) => gap('submit', c), `${style} form ${formLook} submit`), [])
    })
  const run = (selector: string, states: State[]) => gate({ reference: css(failed), culm: css(errorPage(), invalidKept(style, [['invalid', true]])), selector, states })
  test(`${style} shadcn.form with-error: the field and its FieldError (${opts.errorGap} px under the control) match shadcn's invalid Field in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await run(WHOLE, ['rest'])
    assert.equal(cells.length, 6)
    t.diagnostic(cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', '))
    assert.deepEqual(fails(cells, (c) => gap('whole', c), `${style} form whole`), [])
  })
  test(`${style} shadcn.form with-error: the error alone is FieldError in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await run(ERROR, ['rest'])
    assert.equal(cells.length, 6)
    t.diagnostic(cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', '))
    assert.deepEqual(fails(cells, (c) => gap('error', c), `${style} form error`), [])
  })
  test(`${style} shadcn.form with-error: the failed control at rest, hover and focus-visible`, { timeout: 180_000 }, async (t) => {
    const cells = await run(CONTROL, ALL3)
    assert.equal(cells.length, 18)
    t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
    assert.deepEqual(fails(cells, (c) => gap('control', c), `${style} form control`), [])
  })
  test(`${style} shadcn.form with-error: the error sits ${opts.errorGap} px under the control on both pages`, { timeout: 60_000 }, async () => {
    const gapOf = async (html: string, control: string, error: string) => {
      const page = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, 1280, 900)
      try {
        return await page.eval<number>(`document.querySelector(${JSON.stringify(error)}).getBoundingClientRect().top - document.querySelector(${JSON.stringify(control)}).getBoundingClientRect().bottom`)
      } finally {
        await page.close()
      }
    }
    assert.equal(await gapOf(failed, 'input', '[role=alert]'), opts.errorGap)
    assert.equal(await gapOf(errorPage(), 'form input[name=email]', 'form > div > p'), opts.errorGap)
  })
}

// ---------- the Field's containers: field-layout.html (the parts) and field-layout-orientations.html ----------
export function fieldLayoutSuite(style: StyleName, opts: { gap?: NamedGap; todos?: string[] } = {}) {
  for (const t of opts.todos ?? []) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const gap = opts.gap ?? (() => undefined)
  const ins = (block: string, lk: string): Node => {
    const r = insertBlock(registry, block, lk, 'root')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    return r.root
  }
  const layout = (lk: string) => ins('shadcn.field-layout', lk)
  const text = (lk: string, words?: string) => {
    const n = ins('shadcn.field-text', lk)
    return words ? { ...n, props: { ...n.props, runs: [{ text: words }] } } : n
  }
  const sep = (lk: string) => ins('shadcn.field-separator', lk)
  const group = (...kids: Node[]): Node => ({ ...layout('group'), children: kids })
  // the fieldset of the page's child 2: the label variant (text-sm, a 20 px line) with no description
  const labelSet = (): Node => {
    const n = layout('set')
    return { ...n, children: [{ ...n.children![0], style: { base: { ...n.children![0].style!.base, size: 14, lineHeight: 20 / 14 } } }, n.children![2]] }
  }
  function culmPage(children: Node[], gapPx: number): string {
    const site = emptySite('Ada', look)
    const root = site.pages[0].root
    root.style = { base: { padding: 24, gap: gapPx } }
    let n = 0
    const uniq = (x: Node): Node => ({ ...x, id: `n${n++}`, children: x.children?.map(uniq) })
    root.children = children.map(uniq)
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }
  const PARTS: [string, () => Node][] = [
    ['FieldSet, legend variant, with a description and a group', () => layout('set')],
    ['FieldSet, label variant', labelSet],
    ['FieldGroup of three titles', () => group(text('title', 'First'), text('title', 'Second'), text('title', 'Third'))],
    ['FieldContent: a title and a description', () => layout('content')],
    ['FieldSeparator', () => group(text('title', 'First'), sep('line'), text('title', 'Second'))],
    ['FieldSeparator with content', () => group(text('title', 'First'), sep('with-content'), text('title', 'Second'))],
    ['FieldError', () => text('error')],
    ['FieldError with an errors list', () => layout('errors')],
  ]
  // the responsive look carries its own FieldGroup (the queryWidth block its atWidth layers follow)
  const narrow = (): Node => {
    const g = layout('responsive')
    g.style = { base: { ...g.style!.base, maxWidth: { n: 400, unit: 'px' } } } as Node['style']
    return g
  }
  const ORIENTATIONS: [string, () => Node][] = [
    ['Field vertical', () => layout('vertical')],
    ['Field horizontal', () => layout('horizontal')],
    ['Field responsive in a FieldGroup', () => layout('responsive')],
    ['Field responsive in a FieldGroup 400 px wide', narrow],
  ]
  let parts: string, orientations: string, partsPage: string, orientationsPage: string
  before(async () => {
    ;[parts, orientations] = await Promise.all([refPage(style, 'field-layout'), refPage(style, 'field-layout-orientations')])
    partsPage = culmPage(PARTS.map(([, make]) => make()), 24)
    orientationsPage = culmPage(ORIENTATIONS.map(([, make]) => make()), 32)
  })
  PARTS.forEach(([name], i) =>
    test(`${style} shadcn.field-layout ${name} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
      const cells = await gate({ reference: parts, culm: partsPage, selector: nth(i + 1), states: ['rest'] })
      assert.equal(cells.length, 6)
      t.diagnostic(cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', '))
      assert.deepEqual(fails(cells, (c) => gap(`parts ${i + 1}`, c), `${style} field-layout parts ${i + 1}`), [])
    }),
  )
  ORIENTATIONS.forEach(([name], i) =>
    test(`${style} shadcn.field-layout ${name} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
      const cells = await gate({ reference: orientations, culm: orientationsPage, selector: nth(i + 1), states: ['rest'] })
      assert.equal(cells.length, 6)
      t.diagnostic(cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', '))
      assert.deepEqual(fails(cells, (c) => gap(`orientation ${i + 1}`, c), `${style} field-layout orientation ${i + 1}`), [])
    }),
  )
}

// ---------- the dialog and the alert dialog: the closed trigger and the open content (a real click opens the modal) ----------
const OPEN = ['main button']
const CLICK_OPEN = `(() => { const r = document.querySelector('main button').getBoundingClientRect(); return { x: r.left + 5, y: r.top + 5 } })()`
async function opened(html: string, w: number, h = 900) {
  const p = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, w, h)
  const b = await p.eval<{ x: number; y: number }>(CLICK_OPEN)
  await p.click(b.x, b.y)
  await new Promise((r) => setTimeout(r, 500)) // the dialog fades and zooms in 100 to 200 ms: read it settled
  return p
}
/** the open dialog's box and its ::backdrop's colour, at a width: `[x, width, backdrop colour]` */
async function dialogBox(html: string, w: number) {
  const p = await opened(html, w)
  try {
    return await p.eval<[number, number, string]>(`(() => { const d = document.querySelector('dialog'); const r = d.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.width), getComputedStyle(d, '::backdrop').backgroundColor] })()`)
  } finally {
    await p.close()
  }
}

export function dialogSuite(
  style: StyleName,
  opts: { gap?: NamedGap; todos?: string[]; width: number; backdrop: string },
) {
  for (const t of opts.todos ?? []) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const gap = opts.gap ?? (() => undefined)
  function culmPage(settings: [string, string][] = [], centre = false): string {
    const site = emptySite('Ada', look)
    site.centreMaxWidth = centre
    const root = site.pages[0].root
    root.style = { base: { padding: 24, gap: 16 } }
    const r = insertBlock(registry, 'shadcn.dialog', 'default', 'd1')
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
  const SEL = {
    content: '[data-slot=dialog-content], dialog',
    header: '[data-slot=dialog-header], dialog > :nth-child(1)',
    title: '[data-slot=dialog-title], dialog h2',
    description: '[data-slot=dialog-description], dialog h2 + p',
    footer: '[data-slot=dialog-footer], dialog > :nth-last-child(2)',
    cancel: '[data-slot=dialog-footer] > :nth-child(1), dialog > :nth-last-child(2) > :nth-child(1)',
    save: '[data-slot=dialog-footer] > :nth-child(2), dialog > :nth-last-child(2) > :nth-child(2)',
    dismiss: '[data-slot=dialog-footer] > :nth-child(3), dialog > :nth-last-child(2) > :nth-child(3)',
    close: '[data-slot=dialog-content] > [data-slot=dialog-close], dialog > :nth-last-child(1)',
    body: '[data-slot=field-group], dialog > form',
    name: '[data-slot=field-group] > :nth-child(1), dialog > form > :nth-last-child(2)',
    username: '[data-slot=field-group] > :nth-child(2), dialog > form > :nth-last-child(1)',
  }
  const REST: State[] = ['rest']
  const bare = noCaret
  const run = (name: string, reference: () => string, culm: string, selector: string, states: State[]) =>
    test(`${style} shadcn.dialog ${name}`, { timeout: 180_000 }, async (t) => {
      const cells = await gate({ reference: bare(reference()), culm: bare(culm), selector, states, click: OPEN })
      assert.equal(cells.length, 6 * states.length)
      t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
      assert.deepEqual(fails(cells, (c) => gap(name, c), `${style} dialog ${name}`), [])
    })
  let closed: string, open: string, noX: string, footerClose: string, form: string
  before(async () => {
    ;[closed, open, noX, footerClose, form] = await Promise.all(['dialog', 'dialog-open', 'dialog-no-x-open', 'dialog-footer-close-open', 'dialog-form-open'].map((n) => refPage(style, n)))
  })
  // open dialog: every part at rest in every cell, the buttons and the close X also on hover and focus-visible
  for (const part of ['content', 'header', 'title', 'description', 'footer'] as const)
    test(`${style} shadcn.dialog open: ${part} matches shadcn at rest in every cell`, { timeout: 180_000 }, async (t) => {
      const cells = await gate({ reference: bare(open), culm: bare(culmPage()), selector: SEL[part], states: REST, click: OPEN })
      assert.equal(cells.length, 6)
      t.diagnostic(cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', '))
      assert.deepEqual(fails(cells, (c) => gap(part, c), `${style} dialog ${part}`), [])
    })
  for (const part of ['cancel', 'save', 'close'] as const)
    test(`${style} shadcn.dialog open: ${part} at rest, hover and focus-visible`, { timeout: 180_000 }, async (t) => {
      const cells = await gate({ reference: bare(open), culm: bare(culmPage()), selector: SEL[part], states: ALL3, click: OPEN })
      assert.equal(cells.length, 18)
      t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
      assert.deepEqual(fails(cells, (c) => gap(part, c), `${style} dialog ${part}`), [])
    })
  test(`${style} shadcn.dialog closed: the trigger at rest, hover and focus-visible`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference: bare(closed), culm: bare(culmPage()), selector: 'main button', states: ALL3 })
    assert.equal(cells.length, 18)
    t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
    assert.deepEqual(fails(cells, (c) => gap('trigger', c), `${style} dialog trigger`), [])
  })
  // showClose '' (no X) and footerClose (a third button)
  for (const part of ['content', 'header', 'footer'] as const) run(`no X: ${part} at rest`, () => noX, culmPage([['showClose', '']]), SEL[part], REST)
  for (const part of ['content', 'footer', 'dismiss'] as const) run(`footer close: ${part} at rest`, () => footerClose, culmPage([['footerClose', 'show']]), SEL[part], REST)
  // the demo's body: shadcn's Field gap (8 or 12) is core's `gap` on each field (the style's own), so the cells are measured as rendered
  const GAP_4 = 'input{caret-color:transparent!important}'
  const withCss = (h: string, css: string) => h.replace('</head>', `<style>${css}</style></head>`)
  for (const part of ['content', 'header', 'body', 'name', 'username'] as const)
    test(`${style} shadcn.dialog with the demo's body: ${part} at rest`, { timeout: 180_000 }, async (t) => {
      const cells = await gate({ reference: withCss(bare(form), GAP_4), culm: withCss(bare(culmPage([['fields', 'show']], true)), 'input{caret-color:transparent!important}'), selector: SEL[part], states: REST, click: OPEN })
      assert.equal(cells.length, 6)
      t.diagnostic(cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', '))
      assert.deepEqual(fails(cells, (c) => gap(`body ${part}`, c), `${style} dialog body ${part}`), [])
    })
  test(`${style} shadcn.dialog: the content is ${opts.width} px at most, the ::backdrop is ${opts.backdrop} over the whole viewport (1280 and 390 px)`, { timeout: 120_000 }, async () => {
    assert.deepEqual(await dialogBox(culmPage(), 1280), [Math.round((1280 - opts.width) / 2), opts.width, opts.backdrop])
    assert.deepEqual(await dialogBox(culmPage(), 390), [16, 358, opts.backdrop])
  })
}

export function alertDialogSuite(
  style: StyleName,
  opts: { gap?: NamedGap; todos?: string[]; width: number; backdrop: string },
) {
  for (const t of opts.todos ?? []) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const gap = opts.gap ?? (() => undefined)
  function culmPage(settings: [string, string][] = []): string {
    const site = emptySite('Ada', look)
    const root = site.pages[0].root
    root.style = { base: { padding: 24, gap: 16 } }
    const r = insertBlock(registry, 'shadcn.alert-dialog', 'default', 'ad1')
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
  const SEL = {
    content: '[data-slot=alert-dialog-content], dialog',
    header: '[data-slot=alert-dialog-header], dialog > :nth-child(1)',
    description: '[data-slot=alert-dialog-description], dialog h2 + p',
    footer: '[data-slot=alert-dialog-footer], dialog > :nth-child(2)',
    cancel: '[data-slot=alert-dialog-cancel], dialog > :nth-child(2) > :nth-child(1)',
    action: '[data-slot=alert-dialog-action], dialog > :nth-child(2) > :nth-child(2)',
    media: '[data-slot=alert-dialog-media], dialog > :nth-child(1) > :nth-child(1)',
  }
  const REST: State[] = ['rest']
  const bare = noCaret
  let closed: string
  before(async () => {
    closed = await refPage(style, 'alert-dialog')
  })
  const cellsOf = async (reference: string, culm: string, selector: string, states: State[]) => gate({ reference: bare(reference), culm: bare(culm), selector, states, click: OPEN })
  test(`${style} shadcn.alert-dialog closed: the trigger at rest, hover and focus-visible`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference: bare(closed), culm: bare(culmPage()), selector: 'main button', states: ALL3 })
    t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
    assert.deepEqual(fails(cells, (c) => gap('trigger', c), `${style} alert-dialog trigger`), [])
  })
  const PAGES: [string, [string, string][], string[]][] = [
    ['alert-dialog-open', [], ['content', 'header', 'description', 'footer']],
    ['alert-dialog-media-open', [['media', 'show']], ['content', 'header', 'description', 'footer', 'media']],
    ['alert-dialog-sm-open', [['size', 'sm']], ['content', 'header', 'description', 'footer']],
    ['alert-dialog-sm-media-open', [['size', 'sm'], ['media', 'show']], ['content', 'header', 'description', 'footer', 'media']],
  ]
  for (const [file, settings, parts] of PAGES)
    for (const part of parts)
      test(`${style} shadcn.alert-dialog ${file.replace('alert-dialog-', '').replace('-open', '') || 'default'} (${JSON.stringify(Object.fromEntries(settings))}): ${part} matches shadcn at rest in every cell`, { timeout: 180_000 }, async (t) => {
        const cells = await cellsOf(await refPage(style, file), culmPage(settings), SEL[part as keyof typeof SEL], REST)
        assert.equal(cells.length, 6)
        t.diagnostic(cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', '))
        assert.deepEqual(fails(cells, (c) => gap(`${file} ${part}`, c), `${style} alert-dialog ${file} ${part}`), [])
      })
  for (const [file, settings] of [['alert-dialog-open', []], ['alert-dialog-sm-open', [['size', 'sm']]]] as const)
    for (const part of ['cancel', 'action'] as const)
      test(`${style} shadcn.alert-dialog ${file.replace('alert-dialog-', '').replace('-open', '')}: ${part} at rest, hover and focus-visible`, { timeout: 180_000 }, async (t) => {
        const cells = await cellsOf(await refPage(style, file), culmPage(settings as unknown as [string, string][]), SEL[part], ALL3)
        assert.equal(cells.length, 18)
        t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
        assert.deepEqual(fails(cells, (c) => gap(`${file} ${part}`, c), `${style} alert-dialog ${file} ${part}`), [])
      })
  // the content is w-full max-w-xs (320) below 640 px in nova and rhea, the style's width from 640 px; ::backdrop is core's
  test(`${style} shadcn.alert-dialog: the content is ${opts.width} px at 1280 and 320 px at 390, the ::backdrop is ${opts.backdrop}`, { timeout: 120_000 }, async () => {
    assert.deepEqual(await dialogBox(culmPage(), 1280), [Math.round((1280 - opts.width) / 2), opts.width, opts.backdrop])
    assert.deepEqual(await dialogBox(culmPage(), 390), [35, 320, opts.backdrop])
  })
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
  parts?: { name: string; sel: string; ref?: string; states: State[] }[]
  /** the cell is the whole page of a screen, flush with the viewport (the gate's `edge`); `widths` are the widths it runs at (default 1280, 834, 390: the responsive screens add 700) */
  edge?: boolean
  widths?: number[]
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
      const cells = await gate({ reference: c.alone ? aloneReference(i) : reference, culm: c.alone ? culmPage(i) : page, selector: nth(c.alone ? 1 : i + 1), states: ['rest'], click: c.click, edge: c.edge, widths: c.widths })
      assert.equal(cells.length, 2 * (c.widths ?? [1280, 834, 390]).length) // widths x 2 schemes
      assert.deepEqual(fails(cells, (cell) => gap(c.name, cell), `${style} ${o.block} ${c.name}`), [])
    })
    for (const part of c.parts ?? [])
      test(`${style} ${o.block} ${c.name}: ${part.name} matches shadcn on ${part.states.join(', ')}`, { timeout: 240_000 }, async () => {
        const cells = await gate({ reference: noCaret(only(reference)), culm: /(forgot|sign up|sign in) link$/.test(part.name) ? lightScheme(noCaret(only(page))) : noCaret(only(page)), selector: `${nth(i + 1)} ${part.sel}`, referenceSelector: part.ref ? `${nth(i + 1)} ${part.ref}` : undefined, states: part.states, click: c.click, widths: c.widths })
        assert.equal(cells.length, 2 * (c.widths ?? [1280, 834, 390]).length * part.states.length)
        // a link run in a text takes no focus style (gap run-link-focus-outline): its outline is the browser's colour, measured in both directions so that no looser pin hides it
        const run = part.sel.startsWith('p a')
        const recorded = RUN_LINK_FOCUS[o.block.includes('signup') ? 'signup' : 'login']
        if (run) for (const cell of cells.filter((x) => x.state === 'focus-visible')) assert.ok(Math.abs(cell.over - recorded) <= PIN_SLACK, `${cell.width}px ${cell.scheme} focus-visible: ${cell.over} px over, recorded ${recorded}`)
        assert.deepEqual(fails(cells.filter((x) => !(run && x.state === 'focus-visible')), (cell) => gap(`${c.name} ${part.name}`, cell), `${style} ${o.block} ${c.name} ${part.name}`), [])
      })
  }
  return { culmPage, registry, pages: () => ({ reference, page }) }
}

// ---------- the screens (login-01 to signup-05): the whole page of the screen against the style's page ----------
/** The pins of a screen by cell label ("the screen" or "the screen <part>"), width and scheme: measured per width, so a regression at one width is not hidden by a looser one (CULM_PINS=1 prints them). */
export type ScreenPins = Record<string, Record<number, { light: number; dark: number }>>
/** The pixels a run link's focus outline is over, by its words ("Sign up" on a login screen, "Sign in" on a sign-up one): the browser's blue against shadcn's ring/50 (gap run-link-focus-outline). */
const RUN_LINK_FOCUS = { login: 288, signup: 264 }
/** The parts a screen shoots in their states. `sel` is the Culm page's, `ref` the reference's where the element is not the same (a provider with a mark is a link here and a button there). Every selector is below the screen. */
export const SCREEN_PARTS = {
  name: { name: 'the name input', sel: 'input:not([type]):not([tabindex])', ref: 'input[type=text]', states: ['focus-visible'] },
  email: { name: 'the email input', sel: 'input[type=email]', states: ['hover', 'focus-visible'] },
  password: { name: 'the password input', sel: 'input[type=password]', states: ['focus-visible'] },
  submit: { name: 'the submit button', sel: 'form button:first-of-type', ref: 'button[type=submit]', states: ['hover', 'focus-visible'] },
  // login-01 and signup-01: the provider is a button on both pages
  button: { name: 'the provider button', sel: 'form button:last-of-type', ref: 'button[type=button]', states: ['hover', 'focus-visible'] },
  // the others: a link with the mark here, a button there
  provider: { name: 'the provider button', sel: 'a:has(> svg)', ref: 'button:has(> svg)', states: ['hover', 'focus-visible'] },
  // login-05 and signup-05: the logo is a link with an svg too
  provider5: { name: 'the provider button', sel: 'a:has(> svg):not(:has(> svg[aria-label="Acme Inc."]))', ref: 'button:has(> svg)', states: ['hover', 'focus-visible'] },
  forgot: { name: 'the forgot link', sel: 'a[href="/"]:not(:has(svg)):not(:has(div)):not(p a)', ref: 'a.ml-auto', states: ['hover', 'focus-visible'] },
  prompt: { name: 'the sign up link', sel: 'p a:only-of-type', states: ['hover', 'focus-visible'] },
} as const
export const SCREEN_TODOS = [
  "gap run-link-focus-outline: a link run in a text has no focus style, so under keyboard focus it shows the browser's blue outline where shadcn's `a` shows it in ring/50; the focus cells of the link assert that difference",
  "gap field-control-weight: the control inherits the label's weight (500), so a placeholder or typed text is 500 where shadcn's is 400 (`font-medium` is on the label only); the cells that show a placeholder are pinned",
  "gap run-link-hover: a link run in a text has no hover style (core's run style is weight, italic, underline, colour and a few more, no state), so the link under the buttons stays muted on hover where shadcn's FieldDescription turns its `a` to `text-primary`; the hover cells of the link are pinned",
  "gap min-height-svh: shadcn's screen is `min-h-svh`; core's `minHeight` takes px, %, ch, vh and vw, so the kit writes 100vh, which on a phone is the page with its address bar hidden: the screen can scroll by the bar's height. The gate's viewport has no bars, so no cell sees it",
]
export const TODO_FIELD_LABEL_END = "gap field-label-end: the password's label is a row of the word and the link (so the two wrap and never overlap, as shadcn's flex row), and the field under it has no label of its own, its placeholder is its name (core writes aria-label): a click on the word does not focus the field, a screen reader reads the word twice, and the transparent placeholder may show in forced-colours mode. Ask: an end slot on a field's label"
export const TODO_PROVIDER_LINK = "gap provider-link: a provider with a mark is a link (a row with an address: core's button takes no mark in flow, so the row is drawn beside it), where shadcn's is a `button type=button`: it needs an address (`{page: '/'}` until the author sets one), Space does not activate it, and a row takes no `pressed` layer, so Nova's and Rhea's press (`active:translate-y-px`) is not drawn (the gate has no pressed state: unmeasured)"
export const TODO_NEW_PASSWORD = "gap signup-new-password: core writes autocomplete=\"current-password\" on every password field and has no way to write new-password, so a password manager offers the old password on both fields of a sign-up. Ask: an `autocomplete` on a field"
/** One screen of the style against `<name>.html`: the whole page flush with the viewport at 1280, 834, 700 and 390 px, then its parts in their states. */
export function screenSuite(style: StyleName, name: string, o: { parts: (keyof typeof SCREEN_PARTS)[]; pins?: ScreenPins; todos?: string[]; photo?: boolean; widths?: number[]; set?: [string, string][] }) {
  for (const t of [...SCREEN_TODOS, ...(o.todos ?? [])]) test.todo(t)
  const pins = o.pins ?? {}
  const widths = o.widths ?? [1280, 834, 700, 390]
  return compositionSuite(style, {
    block: `shadcn.${name}`,
    page: name,
    column: { padding: 0, gap: 0 },
    photo: o.photo,
    cells: [{ name: 'the screen', look: 'default', set: o.set, parts: o.parts.map((k) => ({ ...SCREEN_PARTS[k], states: [...SCREEN_PARTS[k].states] }) as never), edge: true, widths }],
    gap: (label, c) => pins[label]?.[c.width]?.[c.scheme],
  })
}

/** The data table's demo at rest, against data-table.html. The module is not in a static page: what is compared is the picture it starts from. The hover cell is the first row of the body.
 * The two button icons are filled outlines of lucide's round-capped strokes and differ on their edges (gap shape-stroke-caps, 23 or 24 px): the second test takes the icons off both pages and every cell is under the gate, so the pin is the icons and nothing else. */
export function dataTableSuite(style: StyleName) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  test.todo("gap shape-stroke-caps: the Columns chevron and Email's arrows differ by 23 or 24 px on their edges")
  const cellsOf = async (dress: (html: string) => string) => {
    const site = emptySite('Ada', look)
    site.pages[0].root.style = { base: { padding: 24, gap: 16 } }
    site.pages[0].root.children = [insertOk(registry, 'shadcn.data-table', 'default', 'dt1')]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    const cells = await gate({ reference: dress(await refPage(style, 'data-table')), culm: dress(compiled.html), selector: nth(1), states: ['rest', 'hover'], hover: 'tbody > tr:not([id]):nth-child(1), tr[id$="r1"]' })
    assert.equal(cells.length, 12)
    return cells
  }
  test(`${style} shadcn.data-table matches shadcn in every cell but the two button icons, the first row hovered`, { timeout: 300_000 }, async () => {
    assert.deepEqual(fails(await cellsOf((h) => h), () => 24, `${style} data-table demo`), [])
  })
  test(`${style} shadcn.data-table: without the button icons every cell is exact`, { timeout: 300_000 }, async () => {
    assert.deepEqual(fails(await cellsOf((h) => h.replace('</head>', '<style>button svg{visibility:hidden}</style></head>')), () => undefined, `${style} data-table no icons`), [])
  })
}

/** The message scroller's group chat preview against gate/reference: the card and the line under it, at rest, light and dark, at 1280, 834 and 390. */
export function messageScrollerSuite(style: StyleName) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  test.todo("gap shape-stroke-caps: the restart button's rotate-cw differs by up to 13 px on its edges")
  const cellsOf = async (dress: (html: string) => string) => {
    const site = emptySite('Ada', look)
    site.pages[0].root.style = { base: { padding: 24, gap: 16 } }
    site.pages[0].root.children = [insertOk(registry, 'shadcn.message-scroller', 'group-chat', 'ms1')]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    const cells = await gate({ reference: dress(await refPage(style, 'message-scroller')), culm: dress(compiled.html), selector: nth(1), states: ['rest'] })
    assert.equal(cells.length, 6)
    return cells
  }
  test(`${style} shadcn.message-scroller matches shadcn in every cell but the restart icon`, { timeout: 300_000 }, async () => {
    assert.deepEqual(fails(await cellsOf((h) => h), () => 13, `${style} message-scroller group-chat`), [])
  })
  test(`${style} shadcn.message-scroller: without the icons every cell is exact`, { timeout: 300_000 }, async () => {
    assert.deepEqual(fails(await cellsOf((h) => h.replace('</head>', '<style>button svg{visibility:hidden}</style></head>')), () => undefined, `${style} message-scroller no icons`), [])
  })
}
