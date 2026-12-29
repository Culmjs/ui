// Many exact specs shoot a site without `centreMaxWidth` (the field, input, textarea, native-select, form, input-group and tick specs, and parts of dialog and sheet, set it);
// every `culm init` site has it, and core then lays some things out differently (compile/styles.js).
// So every composition of every block is compiled on both kinds of site and measured at 1280 and at 390, at rest and with each closed layer (details, popover, dialog)
// opened alone: every element's size and place inside its parent, and for each button, link, summary and field its border widths, weight and where its first words sit.
// Then each visible click control (data-s-on click:toggle, set or step) is clicked and the composition measured again, and after it each control the click brought into view (one level deep).
// Not seen: a control two clicks or more away or in a closed layer, more than 3 controls of one value, a state only the pointer or the keyboard gives, other widths, colour.
// Beyond the compositions: shadcn's separator demo row, a long word in every clamped text and in every text shadcn breaks, and a long tooltip. A layer's own box is compared against its trigger and against the window: it differs only if it differs from both.
// A difference fails unless EXCEPTIONS names it. While fixing one block: CENTRED_STYLE=nova CENTRED_BLOCK=tooltip CENTRED_WIDTHS=390 narrow the run.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, walk, type Node } from '@culmjs/core'
import { openPage, type Page } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import { everyComposition } from '../__tests__/fixture.ts'
import { LEFT } from './clip.ts'

type Comp = Record<string, unknown>
type Item = { block: string; look: string; settings: string; node: Node }
type El = { tag: string; text: string; w: number; h: number; x: number; y: number; pw: number; vx?: number; vy?: number; ink: boolean; painted?: boolean; press?: { bw: string; fw: string; at?: [number, number] } }
type Layer = { name: string; els: El[]; undrawn?: string }
type Click = Layer & { changed: boolean; toggle: boolean }
type Cell = { rest: El[]; layers: Layer[]; open: number; clicks: Click[]; expand: { all: number; missed: Record<string, number> } }

/**
 * Differences that stay, matched against `<width> <look> <settings> <place>: <what>`. An entry that matches nothing fails the test, so it goes when its cause goes.
 * A size-only entry says `$` straight after the two sizes, so a box that paints something (`painted`) or also moves is not excused.
 */
const EXCEPTIONS: { block: string; style?: string; what: RegExp; why: string; holds?: (a: El, b: El) => boolean }[] = [
  // the lead's ruling (2026-12-27), not yet put to the owner: a block's own box with a max width sits in the middle of its column on a centred site (core `centred()`); the author changes it with the slot's align.
  // `holds`: excused only when the box really is in the middle (the two side gaps within 1 px) and has not moved up or down
  ...['shadcn.carousel', 'shadcn.collapsible', 'shadcn.questionnaire', 'shadcn.scroll-area'].map((block) => ({ block, what: / rest root [^;]*: place [^;]*$/, why: 'a max-width block sits in the middle of its column', holds: (a: El, b: El) => Math.abs(b.x - (b.pw - b.w - b.x)) <= 1 && near(a.y, b.y) })),
  // a code line is as wide as its column on a centred site (core's rule for code text, `width:100%`) and as wide as its words on a bare one: the box paints nothing and its words start at the same place
  ...['shadcn.code-block', 'shadcn.ai.chat'].map((block) => ({ block, what: / rest pre ".*": size [\d.]+x([\d.]+) -> [\d.]+x\1$/, why: 'an unpainted code line is wider, its words unmoved' })),
  // a `nowrap` stack frame in a scroller: on a centred site its box is its words' width (core: a text's min width is its longest word), on a bare one the column's, and the words run past it; the same ink
  { block: 'shadcn.ai.stack-trace', what: /^390 .* (rest|click#\d+ [^ ]+) span "at [^"]*": size [\d.]+x16 -> [\d.]+x16$/, why: 'an unpainted nowrap span is as wide as its words' },
  { block: 'shadcn.ai.stack-trace', what: /^390 .* long word (rest|click#\d+ [^ ]+) span "at [^"]*": wider with a long word [\d.]+ -> [\d.]+$/, why: 'the same frames in the long-word copy' },
  // a bare page squeezes a `nowrap` description under its own words when the title beside it is long; a centred one keeps it whole and cuts the title, as shadcn's flex item does
  ...['shadcn.trace', 'shadcn.ai.plan', 'shadcn.ai.subagent', 'shadcn.ai.reasoning'].map((block) => ({ block, what: /^390 .* long word rest span "(\+12 -3|[14] of 4 done|48s|12s)": wider with a long word [\d.]+ -> [\d.]+$/, why: 'the bare page squeezes the description' })),
  // `scroll: fit` wraps a cell's words: a bare page breaks a word in the middle, a centred site keeps it whole (core's rule), which is what an author's site shows
  { block: 'shadcn.table', what: /^390 .*"scroll":"fit".* rest (root )?[a-z]+ "[^"]*": (size [^;]*; place [^;]*|size [^;]*|place [^;]*)$/, why: 'the bare page splits words' },
]

const MEASURE = `(async () => {
  const still = () => { for (const a of document.getAnimations()) { try { a.finish() } catch { a.pause() } } }
  const clear = (el) => { const c = getComputedStyle(el).color, a = /rgba?\\([^)]*[,/]\\s*([\\d.]+)\\)/.exec(c); return c === 'transparent' || (a && +a[1] < 0.1) }
  // no ink: what sits inside the kit's clear click layer (a link laid over a row, its words and icon clear), and what a one-pixel clipping box holds (a screen reader's words)
  const noInk = new Set()
  const inkless = (root) => { for (const el of [root, ...root.querySelectorAll('*')]) {
    const s = getComputedStyle(el), r = el.getBoundingClientRect()
    if ((el.matches('a, button') && s.position === 'absolute' && clear(el)) || (r.width <= 1 && r.height <= 1 && r.width + r.height > 0 && s.overflow !== 'visible')) for (const d of el.querySelectorAll('*')) noInk.add(d)
  } }
  const subtree = (root) => [root, ...root.querySelectorAll('*')].filter((el) => !(el.parentElement && el.parentElement.closest('svg')) && !/^(script|style|template)$/i.test(el.tagName))
  const painted = (s) => s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none' || parseFloat(s.borderTopWidth) + parseFloat(s.borderLeftWidth) > 0 || s.boxShadow !== 'none'
  ${LEFT}
  // what clipping ancestors leave less than 1 px of: nobody can see it (a column closed to zero width)
  const clipped = (el, r) => { const [w, h] = left(el, document.querySelector('main')); return (w < 1 && r.width > w) || (h < 1 && r.height > h) }
  const one = (el) => {
    // a fixed box is placed by the window, not by its parent
    const r = el.getBoundingClientRect(), p = getComputedStyle(el).position === 'fixed' ? { left: 0, top: 0 } : el.parentElement.getBoundingClientRect()
    const s = getComputedStyle(el)
    const o = { pw: p.width, painted: painted(s), tag: el.tagName.toLowerCase(), text: (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 18), w: r.width, h: r.height, x: r.left - p.left, y: r.top - p.top,
      // a box of one pixel is a screen reader's words
      ink: (r.width > 1 || r.height > 1) && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !noInk.has(el) && !clipped(el, r) }
    if (!el.matches('button, a, summary, pre, input, select, textarea')) return o
    o.press = { bw: [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth].join(' '), fw: s.fontWeight }
    // a field's words are no text node: they start inside its border and padding, at the side its text-align names
    if (el.matches('input, select, textarea')) {
      o.press.fw += ' ' + s.textAlign
      o.press.at = [parseFloat(s.borderLeftWidth) + parseFloat(s.paddingLeft), parseFloat(s.borderTopWidth) + parseFloat(s.paddingTop)]
      return o
    }
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const host = n.parentElement
      if (!n.nodeValue.trim() || host.closest('svg')) continue
      const hs = getComputedStyle(host), hr = host.getBoundingClientRect()
      if (clear(host) || parseFloat(hs.fontSize) < 2 || (hr.width <= 1 && hr.height <= 1) || !host.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
      const range = document.createRange(); range.selectNodeContents(n)
      const t = range.getBoundingClientRect()
      if (t.width) { o.press.at = [t.left - r.left, t.top - r.top]; break }
    }
    return o
  }
  const LAYER = 'details, [popover], dialog'
  const invoker = (el) => el.id ? document.querySelector('[popovertarget="' + el.id + '"], [commandfor="' + el.id + '"]') : null
  const open = (el) => {
    if (el.tagName === 'DETAILS') { if (el.open) return null; el.open = true; return () => { el.open = false } }
    if (el.tagName === 'DIALOG') { if (el.open) return null; el.showModal(); return () => el.close() }
    if (el.matches(':popover-open')) return null
    const source = invoker(el)
    // the invoker is the implicit anchor. A fixed place in the window, so both pages flip alike, and not its middle: a layer core wrongly centres in the window would sit right there
    if (source) { source.scrollIntoView({ block: 'start', inline: 'nearest' }); window.scrollBy(0, -150) }
    el.showPopover(source ? { source } : undefined)
    return () => el.hidePopover()
  }
  // why a layer that was opened shows nothing: the first box from it outwards that is not drawn
  const why = (el) => {
    for (let e = el; e && e.tagName !== 'MAIN'; e = e.parentElement) {
      const s = getComputedStyle(e)
      for (const [k, v] of [['display', 'none'], ['visibility', 'hidden'], ['opacity', '0']]) if (s[k] === v) return k + ':' + v + ' on ' + (e === el ? 'itself' : 'an ancestor')
    }
    const r = el.getBoundingClientRect()
    return 'empty box ' + Math.round(r.width) + 'x' + Math.round(r.height)
  }
  const main = document.querySelector('main')
  // a control that also submits a form must not leave the page
  document.addEventListener('submit', (e) => e.preventDefault(), true)
  still()
  const out = []
  for (const wrap of main.querySelectorAll(':scope > div > div')) {
    noInk.clear(); inkless(wrap)
    const rest = subtree(wrap).slice(1).map(one)
    const layers = []
    const all = [...wrap.querySelectorAll(LAYER)]
    let shut = 0
    for (const [i, el] of all.entries()) {
      const name = el.tagName === 'DETAILS' ? 'details#' + i : el.tagName === 'DIALOG' ? 'dialog#' + i : 'popover#' + i
      if (el.tagName === 'DETAILS' ? el.open : el.checkVisibility()) continue // already in "rest"
      shut++
      const chain = []
      for (let e = el; e && e !== wrap; e = e.parentElement) if (e.matches(LAYER)) chain.unshift(e)
      const close = []
      try {
        for (const e of chain) { const c = open(e); if (c) close.push(c); still() }
      } catch (e) { layers.push({ name: name + ' ERROR ' + String(e).slice(0, 80), els: [] }); for (const c of close.reverse()) c(); continue }
      void el.offsetWidth; still()
      inkless(el)
      const els = subtree(el).map(one)
      const source = el.tagName === 'DETAILS' ? el.parentElement : invoker(el)
      const r = el.getBoundingClientRect(), t = (source ?? wrap).getBoundingClientRect()
      Object.assign(els[0], { x: r.left - t.left, y: r.top - t.top, vx: r.left, vy: r.top })
      // a details shows its summary when closed too
      const drawn = els.some((x, k) => x.ink && (el.tagName !== 'DETAILS' || (k > 0 && x.tag !== 'summary' && x.h > 0)))
      layers.push({ name, els, ...(drawn ? {} : { undrawn: why(el) }) })
      for (const c of close.reverse()) c()
      still()
    }
    // core's click controls (a tab, an expanded section, a collapsed rail): each visible one is clicked and the whole composition measured, then each one the click brought into view (one level deep);
    // a value that toggles is clicked back, so a row that loads open is not left shut; at most 3 of one value at each level
    const clicks = [], seen = {}, inner = {}, reached = new Set()
    const controls = [...wrap.querySelectorAll('[data-s-on]')].filter((el) => /(^| )click:(toggle|set|step):/.test(el.getAttribute('data-s-on')))
    const visible = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    // what a click may change: core's state attributes, and every box
    const look = () => [wrap, ...wrap.querySelectorAll('*')].map((e) => { const r = e.getBoundingClientRect(); return [...e.attributes].filter((a) => /^data-s-(?!on$)/.test(a.name)).map((a) => a.name + '=' + a.value).join() + [r.x, r.y, r.width, r.height].map(Math.round).join() }).join(';')
    const settle = () => { void wrap.offsetWidth; still(); void wrap.offsetWidth }
    const press = (el, count, path, deeper) => {
      const v = el.getAttribute('data-s-on'), toggle = /(^| )click:toggle:/.test(v)
      if ((count[v] = (count[v] || 0) + 1) > 3) return
      const hidden = controls.filter((c) => !visible(c))
      const before = look()
      el.click(); settle(); reached.add(el)
      noInk.clear(); inkless(wrap)
      const name = path + 'click#' + clicks.length + ' ' + v.slice(0, 44)
      clicks.push({ name, toggle, changed: look() !== before, els: subtree(wrap).slice(1).map(one) })
      if (deeper) for (const sub of hidden.filter(visible)) if (visible(sub)) press(sub, inner, name.split(' ')[0] + '>', false)
      if (toggle) { el.click(); settle() }
    }
    for (const el of controls) if (visible(el)) press(el, seen, '', true)
    const expand = { all: 0, missed: {} }
    for (const el of controls) {
      if (!/(^| )click:toggle:/.test(el.getAttribute('data-s-on'))) continue
      expand.all++
      if (reached.has(el)) continue
      const why = el.closest(LAYER) ? 'in a closed layer' : visible(el) ? 'past the cap of 3 of one value' : 'not in view after one click'
      expand.missed[why] = (expand.missed[why] || 0) + 1
    }
    window.scrollTo(0, 0)
    // every layer is either open at load (measured at rest) or opened here
    out.push({ rest, layers, open: all.length - shut, clicks, expand })
  }
  return out
})()`

const near = (a: number, b: number) => Math.abs(a - b) <= 0.5
const n1 = (n: number) => +n.toFixed(1)
/** What differs between one element on the bare page (a) and on the centred one (b). */
function differs(a: El, b: El): string[] {
  if (!a.ink && !b.ink) return []
  // a screen reader's words: a box one pixel high or wide on both sides has no ink
  if (/^(p|span|h[1-6])$/.test(a.tag) && Math.min(a.w, a.h) <= 1 && Math.min(b.w, b.h) <= 1) return []
  const what: string[] = []
  if (a.ink !== b.ink) what.push(`ink ${a.ink} -> ${b.ink}`)
  if (!near(a.w, b.w) || !near(a.h, b.h)) what.push(`size ${n1(a.w)}x${n1(a.h)} -> ${n1(b.w)}x${n1(b.h)}${a.painted || b.painted ? ' painted' : ''}`)
  if ((!near(a.x, b.x) || !near(a.y, b.y)) && (a.vx === undefined || !near(a.vx, b.vx!) || !near(a.vy!, b.vy!))) what.push(`place ${n1(a.x)},${n1(a.y)} -> ${n1(b.x)},${n1(b.y)}`)
  if (a.press && b.press) {
    if (a.press.bw !== b.press.bw) what.push(`border ${a.press.bw} -> ${b.press.bw}`)
    if (a.press.fw !== b.press.fw) what.push(`weight ${a.press.fw} -> ${b.press.fw}`)
    const [p, q] = [a.press.at, b.press.at]
    if (!p !== !q || (p && q && (!near(p[0], q[0]) || !near(p[1], q[1])))) what.push(`words ${p?.map(n1)} -> ${q?.map(n1)}`)
  }
  return what
}

// shadcn's separator demo: words either side of a vertical separator in a row 20 px high that centres its items. No composition draws a vertical separator in a row.
const separatorDemo = (registry: ReturnType<typeof createRegistry>): Item => {
  const inserted = insertBlock(registry, 'shadcn.separator', 'default', 'sepdemo')
  assert.ok(inserted.ok)
  const set = applySetting(registry, inserted.root, 'orientation', 'vertical')
  assert.ok(set.ok)
  const word = (id: string, text: string): Node => ({ id, kind: 'text', name: 'Word', slot: {}, props: { level: 'p', runs: [{ text }] }, style: { base: { margin: 0, size: 14, lineHeight: 20 / 14 } } })
  const row: Node = { id: 'seprow', kind: 'row', name: 'Row', slot: {}, style: { base: { gap: 16, align: 'center', height: { n: 20, unit: 'px' }, width: 'fill' }, phone: { direction: 'row' } }, children: [word('sepw1', 'Blog'), set.root, word('sepw2', 'Docs')] }
  return { block: 'shadcn.separator', look: 'default', settings: 'demo row', node: row }
}

// No composition has a long word: in every look with a clamped text, a word with no place to break must not run out of its box. A centred site never splits a word (core), so
// only the widths are held: nothing may be wider than on the bare page.
const LONG = 'long word'
const longWord = (item: Item): Item | undefined => {
  const node = structuredClone(item.node)
  let clamped = 0
  walk(node, (n) => {
    if (n.kind !== 'text' || !n.style?.base?.clampLines) return
    n.props = { ...n.props, runs: [{ text: 'salesdashboardreport'.repeat(6) }] }
    clamped++
  })
  return clamped ? { ...item, settings: LONG, node } : undefined
}

const env = (k: string) => process.env[k] || undefined
const styles = (['new-york', 'nova', 'rhea'] as const).filter((s) => !env('CENTRED_STYLE') || s === env('CENTRED_STYLE'))
const widths = (env('CENTRED_WIDTHS') ?? '1280,390').split(',').map(Number)
// a full run must not pass on nothing: floors a little under what it measured on 2026-12-27
const FLOORS = { 'new-york': { compositions: 1950, elements: 280_000, layers: 355, clicked: 1220, changed: 1180 }, nova: { compositions: 1960, elements: 281_000, layers: 355, clicked: 1220, changed: 1180 }, rhea: { compositions: 1960, elements: 281_000, layers: 355, clicked: 1220, changed: 1180 } }
const only = new RegExp(env('CENTRED_BLOCK') ?? '.')

for (const style of styles) {
  test(`${style}: every composition measures the same on a centreMaxWidth site as on a bare one`, { timeout: 3_600_000 }, async () => {
    const plugin = makePlugin(style)
    const registry = createRegistry()
    registry.use(plugin)
    const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!

    // one composition as the node a site holds: its settings applied, a form round a field that has none
    const itemOf = (c: Comp): Item => {
      const { block, id, look: lk, ...settings } = c
      const inserted = insertBlock(registry, block as string, lk as string, id as string)
      assert.ok(inserted.ok, inserted.ok ? '' : JSON.stringify(inserted.problems))
      let root = inserted.root
      for (const [key, value] of Object.entries(settings)) {
        const s = applySetting(registry, root, key, value as never)
        assert.ok(s.ok, s.ok ? '' : `${block} ${key}: ${JSON.stringify(s.problems)}`)
        root = s.root
      }
      // as a real site holds it: core's `addBlock` gives a block with no slot of its own `stretch` (ops/blocks.js), which a centred site writes nothing for
      if (!Object.keys(root.slot).length) root = { ...root, slot: { grow: 0, align: 'stretch' } }
      const kinds = new Set<string>()
      walk(root, (n) => kinds.add(n.kind))
      if (kinds.has('field') && !kinds.has('form')) root = { kind: 'form', id: `fm${id}`, name: 'Form', slot: {}, props: { formId: `f${id}` }, children: [root] } as Node
      return { block: block as string, look: lk as string, settings: JSON.stringify(settings), node: root }
    }
    const compile = (items: Item[], centre: boolean) => {
      const site = emptySite('Ada', look)
      site.centreMaxWidth = centre
      site.pages[0].root.style = { base: { padding: 24, gap: 16 } }
      site.pages[0].root.children = items.map((item, i) => ({ kind: 'column', id: `wrap${i}`, name: 'Cell', slot: {}, style: { base: { width: 'fill' } }, children: [item.node] }) as Node)
      const page = compilePage(site, 'home', { registry })
      assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
      return page
    }

    const items = everyComposition(plugin).filter((c) => only.test(c.block as string)).map(itemOf)
    if (only.test('shadcn.separator')) items.push(separatorDemo(registry))
    assert.ok(items.length, `CENTRED_BLOCK=${env('CENTRED_BLOCK')} matches no block: nothing was measured`)
    const perLook = new Map(items.map((i) => [`${i.block} ${i.look} ${i.node.kind}`, i]))
    for (const item of [...perLook.values()]) {
      const long = longWord(item)
      if (long) items.push(long)
    }
    // pages of at most 1,900 elements (core's ceiling is 2,000)
    const empty = compile([], false).stats.elements
    const pages: Item[][] = [[]]
    let used = 0
    for (const item of items) {
      const size = compile([item], false).stats.elements - empty
      // a long-word copy keeps its composition's ids, so the copies start a page of their own
      if (used + size > 1900 || (item.settings === LONG && used && pages.at(-1)![0].settings !== LONG)) (pages.push([]), (used = 0))
      pages.at(-1)!.push(item)
      used += size
    }

    const dir = await mkdtemp(join(tmpdir(), 'culm-ui-centred-'))
    let browser: Page | undefined
    const measure = async (file: string, width: number): Promise<Cell[]> => {
      const url = pathToFileURL(join(dir, file)).href
      browser ??= await openPage('about:blank', width, 900)
      await browser.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false })
      await browser.send('Page.navigate', { url })
      let ready = false
      for (let i = 0; i < 1200 && !ready; i++) {
        ready = await browser.eval<boolean>(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete'`).catch(() => false)
        if (!ready) await new Promise((r) => setTimeout(r, 50))
      }
      assert.ok(ready, `${file} did not load`)
      await browser.eval(`document.fonts.ready.then(() => true)`)
      // a turning spinner's box changes with its angle, and an opening layer is measured at rest
      await browser.eval(`{ const s = new CSSStyleSheet(); s.replaceSync('*,*::before,*::after{animation:none!important;transition:none!important}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, s] } true`)
      return browser.eval<Cell[]>(MEASURE)
    }

    // one line per width, block, look, place and property: how many compositions, and the first
    const found = new Map<string, { n: number; first: string }>()
    const hit = new Set<number>()
    const undrawn = new Map<string, number>()
    let elements = 0
    let opened = 0
    let loadOpen = 0
    let clicked = 0
    let changed = 0
    let expand = 0
    const missed: Record<string, number> = {}
    try {
      for (const [p, page] of pages.entries()) {
        await writeFile(join(dir, `bare-${p}.html`), compile(page, false).html)
        await writeFile(join(dir, `centred-${p}.html`), compile(page, true).html)
        for (const width of widths) {
          const bare = await measure(`bare-${p}.html`, width)
          const centred = await measure(`centred-${p}.html`, width)
          assert.equal(bare.length, page.length)
          assert.equal(centred.length, page.length)
          for (const [c, { block, look: lk, settings }] of page.entries()) {
            const note = (what: string, x?: El, y?: El) => {
              const skip = EXCEPTIONS.findIndex((e) => e.block === block && (e.style ?? style) === style && e.what.test(`${width} ${lk} ${settings} ${what}`) && (!e.holds || (!!x && !!y && e.holds(x, y))))
              if (skip >= 0) return void hit.add(skip)
              const key = `${width} ${block} ${lk}: ${what}`
              const seen = found.get(key)
              if (seen) seen.n++
              else found.set(key, { n: 1, first: settings })
            }
            // what already differs at rest is told once
            const atRest = new Set<string>()
            const scope = (name: string, a: El[], b: El[]) => {
              if (a.length !== b.length) return note(`${name}: ${a.length} elements -> ${b.length}`)
              for (const [i, x] of a.entries()) {
                elements++
                const what = settings === LONG ? (x.ink && x.tag !== 'pre' && b[i].w > x.w + 0.5 ? [`wider with a long word ${n1(x.w)} -> ${n1(b[i].w)}`] : []) : differs(x, b[i])
                // the block's own box at rest is `root`: the first element of its wrapper, past the form this test puts round a bare field
                if (!what.length) continue
                if (name === 'rest') atRest.add(`${i}:${what.join('; ')}`)
                else if (name.includes('click#') && atRest.has(`${i}:${what.join('; ')}`)) continue
                note(`${name} ${i === 0 && name === 'rest' ? 'root ' : ''}${x.tag} "${x.text}": ${what.join('; ')}`, x, b[i])
              }
            }
            const [a, b] = [bare[c], centred[c]]
            loadOpen += a.open
            if (a.open !== b.open) note(`${a.open} layers open at load -> ${b.open}`)
            scope('rest', a.rest, b.rest)
            expand += a.expand.all
            for (const [why, n] of Object.entries(a.expand.missed)) missed[why] = (missed[why] ?? 0) + n
            if (a.clicks.length !== b.clicks.length) note(`${a.clicks.length} controls to click -> ${b.clicks.length}`)
            else
              for (const [k, state] of a.clicks.entries()) {
                clicked++
                const other = b.clicks[k]
                if (state.changed) changed++
                // a toggle that changes nothing on either site means core's script did not run; a `set` to the value already set changes nothing
                if (state.changed !== other.changed || (state.toggle && !state.changed)) note(`${state.name}: the click changed the page: bare ${state.changed}, centred ${other.changed}`)
                scope(state.name, state.els, other.els)
              }
            if (a.layers.length !== b.layers.length) note(`${a.layers.length} closed layers -> ${b.layers.length}`)
            else
              for (const [k, layer] of a.layers.entries()) {
                opened++
                const other = b.layers[k]
                if (layer.name.includes('ERROR') || other.name.includes('ERROR')) note(`${layer.name} / ${other.name}`)
                else scope(layer.name, layer.els, other.els)
                if (layer.undrawn && other.undrawn) undrawn.set(`${width} ${block}: ${layer.name.replace(/#\d+/, '')} ${layer.undrawn}`, (undrawn.get(`${width} ${block}: ${layer.name.replace(/#\d+/, '')} ${layer.undrawn}`) ?? 0) + 1)
              }
          }
        }
      }
    } finally {
      await browser?.close()
      await rm(dir, { recursive: true, force: true })
    }
    console.log(`${style}: ${items.length} compositions on ${pages.length} pages at ${widths.join(' and ')}, ${elements} element pairs, ${opened} closed layers opened, ${loadOpen} open at load and measured at rest, ${clicked} controls clicked (${changed} changed the page), ${expand} expand controls of which not reached ${JSON.stringify(missed)}, ${[...undrawn.values()].reduce((s, n) => s + n, 0)} drew nothing on both sites`)
    for (const [k, n] of undrawn) console.log(`  drew nothing: ${k} (${n})`)
    assert.deepEqual([...found].map(([key, v]) => `${key} (${v.n}, first ${v.first})`), [])
    // unused exceptions and the floors only mean something on an unfiltered run
    if (!env('CENTRED_BLOCK') && !env('CENTRED_WIDTHS')) {
      const measured = { compositions: items.length, elements, layers: opened, clicked, changed }
      for (const [k, floor] of Object.entries(FLOORS[style])) assert.ok(measured[k as keyof typeof measured] >= floor && floor > 0, `${k}: measured ${measured[k as keyof typeof measured]}, floor ${floor}`)
    }
    if (!env('CENTRED_BLOCK') && !env('CENTRED_WIDTHS')) assert.deepEqual(EXCEPTIONS.filter((x, i) => (x.style ?? style) === style && !hit.has(i)).map((x) => `unused exception: ${x.block} ${x.what}`), [])
  })
}

// ---- what core cannot do on a `centreMaxWidth` site, held so that each fails when it closes, and the long tooltip

const URL_WORD = `https://example.com/${'salesdashboardreport'.repeat(5)}`
const WORD = 'salesdashboardreport'.repeat(6)
type Probe = { block: string; look: string; ids: string[]; /** the words are in a closed row: its trigger is clicked first */ click?: true }
// shadcn says `wrap-break-word` or `break-words` on: BubbleContent, MessageContent (so its header and footer too), MarkerContent, BreadcrumbList and a trace's collapsible content (the AI traces' text rows)
const BROKEN: Probe[] = [
  { block: 'shadcn.bubble', look: 'default', ids: ['content'] },
  { block: 'shadcn.message', look: 'default', ids: ['content'] },
  { block: 'shadcn.message', look: 'header-footer', ids: ['headertext'] },
  { block: 'shadcn.message', look: 'header-footer', ids: ['footertext'] },
  { block: 'shadcn.marker', look: 'default', ids: ['label'] },
  { block: 'shadcn.breadcrumb', look: 'default', ids: ['pga'] },
  { block: 'shadcn.trace', look: 'collapsible', ids: ['detail'], click: true },
  { block: 'shadcn.ai.plan', look: 'in-progress', ids: ['x2'] },
]
// shadcn says `truncate` on an attachment's title and description and on a trace's title: it draws "…"
const TRUNCATED: Probe[] = [
  { block: 'shadcn.attachment', look: 'default', ids: ['title', 'description'] },
  { block: 'shadcn.attachment-group', look: 'group', ids: ['title1', 'description1'] },
  { block: 'shadcn.trace', look: 'line', ids: ['title'] },
  ...['plan done r1title', 'task open r1title', 'queue completed r1title', 'chain-of-thought collapsed r1title', 'chat thread r1title', 'stack-trace reset r1title', 'subagent run-open r1title', 'terminal open r1title', 'test-results run-open r1title'].map((x) => {
    const [b, look, id] = x.split(' ')
    return { block: `shadcn.ai.${b}`, look, ids: [id] }
  }),
]

/** One block with `words` in the named nodes, on one kind of site, measured in a page of its own; `run` reads the page. */
const probe = async <T>(browser: Page, dir: string, style: (typeof styles)[number], p: Probe, words: string, centre: boolean, width: number, run: string): Promise<T> => {
  const plugin = makePlugin(style)
  const registry = createRegistry()
  registry.use(plugin)
  const inserted = insertBlock(registry, p.block, p.look, 'p')
  assert.ok(inserted.ok, `${p.block} ${p.look}`)
  let node = inserted.root
  const found = new Set<string>()
  walk(node, (n) => {
    const id = p.ids.find((i) => n.id === `p.${i}` || n.id === `p${i}` || n.id === i)
    if (!id) return
    found.add(id)
    if (n.kind === 'text') n.props = { ...n.props, runs: [{ text: words }] }
  })
  assert.deepEqual([...found].sort(), [...p.ids].sort(), `${p.block} ${p.look}: nodes`)
  if (!Object.keys(node.slot).length) node = { ...node, slot: { grow: 0, align: 'stretch' } }
  const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
  site.centreMaxWidth = centre
  site.pages[0].root.style = { base: { padding: [200, 24, 24, 24] } }
  site.pages[0].root.children = [{ kind: 'column', id: 'cell', name: 'Cell', slot: {}, style: { base: { width: 'fill' } }, children: [node] } as Node]
  const page = compilePage(site, 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  const file = join(dir, `probe.html`)
  await writeFile(file, page.html)
  const url = `${pathToFileURL(file).href}?${Math.random()}`
  await browser.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false })
  await browser.send('Page.navigate', { url })
  let ready = false
  for (let i = 0; i < 1200 && !ready; i++) {
    ready = await browser.eval<boolean>(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete'`).catch(() => false)
    if (!ready) await new Promise((r) => setTimeout(r, 50))
  }
  assert.ok(ready, 'the probe page did not load')
  await browser.eval(`document.fonts.ready.then(() => true)`)
  return browser.eval<T>(run)
}

// the elements that hold `words`: how each runs out of its box or its column, and how it is cut
const READ = (words: string, click = false) => `${click ? `document.querySelector('[data-s-on*="click:toggle"]').click(), ` : ''}[...document.querySelectorAll('main *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.includes(${JSON.stringify(words)}))).map((e) => {
  const s = getComputedStyle(e), r = e.getBoundingClientRect()
  return { out: (e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1) || r.right > document.querySelector('main').getBoundingClientRect().right + 1, clamp: s.webkitLineClamp, ellipsis: s.textOverflow }
})`
type Read = { out: boolean; clamp: string; ellipsis: string }[]

const withBrowser = async (run: (browser: Page, dir: string) => Promise<void>) => {
  const dir = await mkdtemp(join(tmpdir(), 'culm-ui-centred-'))
  const browser = await openPage('about:blank', 390, 900)
  try {
    await run(browser, dir)
  } finally {
    await browser.close()
    await rm(dir, { recursive: true, force: true })
  }
}

for (const style of styles) {
  // gap centred-word-break: core writes `overflow-wrap: normal; word-break: normal` on every text of a `centreMaxWidth` site and has no key for either
  test(`${style}: gap centred-word-break: a long URL where shadcn breaks it runs out on a centreMaxWidth site`, { timeout: 300_000 }, () =>
    withBrowser(async (browser, dir) => {
      for (const p of BROKEN.filter((x) => only.test(x.block))) {
        const out = async (centre: boolean) => (await probe<Read>(browser, dir, style, p, URL_WORD, centre, 390, READ(URL_WORD, p.click))).map((r) => r.out)
        assert.deepEqual([p.block, p.ids, await out(false), await out(true)], [p.block, p.ids, [false], [true]])
      }
    }))

  // gap centred-truncate-ellipsis: the clamp draws "…" only where a second line exists, a `centreMaxWidth` site never makes one out of a single word, and core has no `text-overflow`
  test(`${style}: gap centred-truncate-ellipsis: a long word shadcn truncates with an ellipsis is cut without one on a centreMaxWidth site`, { timeout: 300_000 }, () =>
    withBrowser(async (browser, dir) => {
      for (const p of TRUNCATED.filter((x) => only.test(x.block))) {
        const cut = async (centre: boolean) => (await probe<Read>(browser, dir, style, p, WORD, centre, 390, READ(WORD))).map((r) => ({ out: r.out, ellipsis: r.ellipsis }))
        // bare: the word breaks into lines, so the clamp has a second line to cut and draws "…"; centred: one line, wider than its box
        assert.deepEqual([p.block, await cut(false), await cut(true)], [p.block, p.ids.map(() => ({ out: false, ellipsis: 'clip' })), p.ids.map(() => ({ out: true, ellipsis: 'clip' }))])
      }
    }))

  // the long tooltip: at most `max-w-xs` (320 px) with its padding, wrapped, on its trigger (New York's source has no limit: the kit's own there)
  test(`${style}: a long tooltip is at most 320 px wide, wraps and touches its trigger on both kinds of site`, { timeout: 120_000 }, () =>
    withBrowser(async (browser, dir) => {
      if (!only.test('shadcn.tooltip')) return
      const long = 'Add this file to your library so that every member of the team can find it and open it from anywhere. '.repeat(2)
      for (const centre of [false, true])
        for (const width of [1280, 390]) {
          const got = await probe<{ w: number; h: number; above: number; over: boolean }>(browser, dir, style, { block: 'shadcn.tooltip', look: 'default', ids: ['text'] }, long, centre, width, `(() => {
            const tip = document.querySelector('[popover]'), by = document.querySelector('[popovertarget="' + tip.id + '"], [commandfor="' + tip.id + '"], [interestfor="' + tip.id + '"]')
            tip.showPopover({ source: by })
            for (const a of document.getAnimations()) a.finish()
            const r = tip.getBoundingClientRect(), t = by.getBoundingClientRect()
            return { w: r.width, h: r.height, above: t.top - r.bottom, over: r.left < t.right && r.right > t.left }
          })()`)
          const what = `${centre ? 'centred' : 'bare'} ${width}: ${JSON.stringify(got)}`
          assert.ok(got.w <= 320 && got.w > 250, what)
          assert.ok(got.h > 40, `wrapped, ${what}`)
          assert.ok(got.over && got.above >= -1 && got.above <= 8, `on its trigger, ${what}`)
        }
    }))
}
