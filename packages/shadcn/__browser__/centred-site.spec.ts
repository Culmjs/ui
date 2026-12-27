// The exact specs shoot a site without `centreMaxWidth`; every `culm init` site has it, and core then lays some things out differently (compile/styles.js).
// So every composition of every block is compiled on both kinds of site and measured at 1280 and at 390, at rest and with each closed layer (details, popover, dialog)
// opened alone: every element's size and place inside its parent, and for each button, link and summary its border widths, weight and where its first words sit.
// Then each visible click control (data-s-on click:toggle, set or step) is clicked and the composition measured again. Not seen: a control not visible at rest, a state only the pointer or the keyboard gives, other widths.
// Beyond the compositions: shadcn's separator demo row, and a long word in every clamped text. A layer's own box is compared against its trigger and against the window: it differs only if it differs from both.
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

type Comp = Record<string, unknown>
type Item = { block: string; look: string; settings: string; node: Node }
type El = { tag: string; text: string; w: number; h: number; x: number; y: number; vx?: number; vy?: number; ink: boolean; painted?: boolean; press?: { bw: string; fw: string; at?: [number, number] } }
type Layer = { name: string; els: El[]; undrawn?: string }
type Cell = { rest: El[]; layers: Layer[]; open: number; clicks: Layer[] }

/**
 * Differences that stay, matched against `<width> <look> <settings> <place>: <what>`. An entry that matches nothing fails the test, so it goes when its cause goes.
 * A size-only entry says `$` straight after the two sizes, so a box that paints something (`painted`) or also moves is not excused.
 */
const EXCEPTIONS: { block: string; style?: string; what: RegExp; why: string }[] = [
  // the lead's ruling (2026-12-27), not yet put to the owner: a block's own box with a max width sits in the middle of its column on a centred site (core `centred()`); the author changes it with the slot's align
  ...['shadcn.carousel', 'shadcn.collapsible', 'shadcn.attachment', 'shadcn.questionnaire'].map((block) => ({ block, what: / rest root .*: place [^;]*$/, why: 'a max-width block sits in the middle of its column' })),
  // a code line is as wide as its column on a centred site (core's rule for code text, `width:100%`) and as wide as its words on a bare one: the box paints nothing and its words start at the same place
  ...['shadcn.code-block', 'shadcn.ai.chat'].map((block) => ({ block, what: / rest pre ".*": size [\d.]+x([\d.]+) -> [\d.]+x\1$/, why: 'an unpainted code line is wider, its words unmoved' })),
  // a `nowrap` stack frame in a scroller: on a centred site its box is its words' width (core: a text's min width is its longest word), on a bare one the column's, and the words run past it; the same ink
  { block: 'shadcn.ai.stack-trace', what: /^390 .* rest span "at .*": size [\d.]+x16 -> [\d.]+x16$/, why: 'an unpainted nowrap span is as wide as its words' },
  // only the bare page differs, and no `culm init` site is bare: core stacks a row on a phone by itself there and not on a centred site, where the row stays as shadcn's does
  { block: 'shadcn.form', what: /^390 signup .* rest .*: (size|place) /, why: 'the bare page stacks the email and its button; the row is the kit\'s own (shadcn has no form markup)' },
  { block: 'shadcn.input-group', what: /^390 .* rest .*: (size|place) /, why: 'the bare page stacks the group; exact-input-group*.spec.ts hold the centred one to shadcn at 390, the bare one is 25,000 px and more over' },
  // New York's alone: its value is a second line there
  { block: 'shadcn.progress', style: 'new-york', what: /^390 static .* rest .*: (size|place) /, why: 'the bare page stacks the label and the value; New York has no labelled Progress, the row is the kit\'s own' },
  // named gap: a trace row is `width: fit` rows round its title, which a word with no place to break stretches past the column (bare truncates it, as shadcn does); the clamped titles of other blocks are held
  ...['plan', 'task', 'queue', 'chain-of-thought', 'chat', 'stack-trace', 'subagent', 'terminal', 'test-results'].map((b) => `shadcn.ai.${b}`).map((block) => ({ block, what: /^390 .* long word (rest|click#).*: wider with a long word /, why: 'an unbroken word widens a fit-width trace row' })),
  // `scroll: fit` wraps a cell's words: a bare page breaks a word in the middle, a centred site keeps it whole (core's rule), which is what an author's site shows
  { block: 'shadcn.table', what: /^390 .*"scroll":"fit".* rest .*: (size|place) /, why: 'the bare page splits words' },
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
  const one = (el) => {
    // a fixed box is placed by the window, not by its parent
    const r = el.getBoundingClientRect(), p = getComputedStyle(el).position === 'fixed' ? { left: 0, top: 0 } : el.parentElement.getBoundingClientRect()
    const o = { tag: el.tagName.toLowerCase(), text: (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 18), w: r.width, h: r.height, x: r.left - p.left, y: r.top - p.top,
      // a box of one pixel is a screen reader's words
      ink: (r.width > 1 || r.height > 1) && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !noInk.has(el) }
    if (!el.matches('button, a, summary, pre')) return o
    const s = getComputedStyle(el)
    if (el.matches('pre') && (s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none' || parseFloat(s.borderTopWidth) + parseFloat(s.borderLeftWidth) > 0 || s.boxShadow !== 'none')) o.painted = true
    o.press = { bw: [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth].join(' '), fw: s.fontWeight }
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
    // core's click controls (a tab, an expanded section, a collapsed rail): each visible one is clicked, the whole composition measured, a pure toggle clicked back; at most 3 of one value
    const clicks = [], seen = {}
    for (const el of wrap.querySelectorAll('[data-s-on]')) {
      const v = el.getAttribute('data-s-on')
      if (!/(^| )click:(toggle|set|step):/.test(v) || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
      if ((seen[v] = (seen[v] || 0) + 1) > 3) continue
      el.click()
      void wrap.offsetWidth; still(); void wrap.offsetWidth
      noInk.clear(); inkless(wrap)
      clicks.push({ name: 'click#' + clicks.length + ' ' + v.slice(0, 44), els: subtree(wrap).slice(1).map(one) })
      if (!/(^| )click:(set|step):/.test(v)) { el.click(); void wrap.offsetWidth; still() }
    }
    window.scrollTo(0, 0)
    // every layer is either open at load (measured at rest) or opened here
    out.push({ rest, layers, open: all.length - shut, clicks })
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
            const note = (what: string) => {
              const skip = EXCEPTIONS.findIndex((x) => x.block === block && (x.style ?? style) === style && x.what.test(`${width} ${lk} ${settings} ${what}`))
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
                else if (name.startsWith('click#') && atRest.has(`${i}:${what.join('; ')}`)) continue
                note(`${name} ${i === 0 && name === 'rest' ? 'root ' : ''}${x.tag} "${x.text}": ${what.join('; ')}`)
              }
            }
            const [a, b] = [bare[c], centred[c]]
            loadOpen += a.open
            if (a.open !== b.open) note(`${a.open} layers open at load -> ${b.open}`)
            scope('rest', a.rest, b.rest)
            if (a.clicks.length !== b.clicks.length) note(`${a.clicks.length} controls to click -> ${b.clicks.length}`)
            else
              for (const [k, state] of a.clicks.entries()) {
                clicked++
                scope(state.name, state.els, b.clicks[k].els)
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
    console.log(`${style}: ${items.length} compositions on ${pages.length} pages at ${widths.join(' and ')}, ${elements} element pairs, ${opened} closed layers opened, ${loadOpen} open at load and measured at rest, ${clicked} controls clicked, ${[...undrawn.values()].reduce((s, n) => s + n, 0)} drew nothing on both sites`)
    for (const [k, n] of undrawn) console.log(`  drew nothing: ${k} (${n})`)
    assert.deepEqual([...found].map(([key, v]) => `${key} (${v.n}, first ${v.first})`), [])
    // unused exceptions only mean something on an unfiltered run
    if (!env('CENTRED_BLOCK') && !env('CENTRED_WIDTHS')) assert.deepEqual(EXCEPTIONS.filter((x, i) => (x.style ?? style) === style && !hit.has(i)).map((x) => `unused exception: ${x.block} ${x.what}`), [])
  })
}
