import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compilePage, createRegistry, emptySite, insertBlock, walk } from '@culmjs/core'
import { openPage, type Page } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import { STYLES } from '../src/styles/index.ts'

// Every `culm init` site sets `centreMaxWidth`; the exact specs' page does not, and core compiles another css with it (dist/compile/styles.js: `min-width: min-content` on a text item, among others).
// So every look of every sidebar block is built both ways and compared: at 1280 px every element's size and place at rest and after each visible click control and menu opener (and each control such a click brings into view, at any depth), and at 390 px with the phone's sheet open.
// The demo's own words fit their rows, so each is built once more with one long unbroken word in EVERY text, label and placeholder. There only widths are held (nothing wider than on the bare page):
// a bare page breaks a word and a centred site never does (core gap centred-word-break), so heights and places differ by design. The bare page is the one the exact specs pin against shadcn.
const BLOCKS = ['sidebar', ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 16].map((n) => `sidebar-${String(n).padStart(2, '0')}`)].map((n) => `shadcn.${n}`)

const LONG = 'salesdashboardreport'.repeat(6)

const measureScript = (clickToo = true) => `(() => {
  const main = document.querySelector('main')
  const finish = () => { void main.offsetWidth; for (const a of document.getAnimations()) { try { a.finish() } catch (e) {} } void main.offsetWidth }
  const clear = (el) => { const c = getComputedStyle(el).color, a = /rgba?\\([^)]*[,/]\\s*([\\d.]+)\\)/.exec(c); return c === 'transparent' || (a && +a[1] < 0.1) }
  const measure = () => {
    // no ink: what sits inside a clear link or button laid over a row, and what a one-pixel clipping box holds. Their own boxes still count.
    const noInk = new Set()
    for (const el of main.querySelectorAll('*')) {
      if (noInk.has(el)) continue
      const s = getComputedStyle(el), r = el.getBoundingClientRect()
      if ((el.matches('a, button') && s.position === 'absolute' && clear(el)) || (r.width <= 1 && r.height <= 1 && r.width + r.height > 0 && s.overflow !== 'visible')) for (const d of el.querySelectorAll('*')) noInk.add(d)
    }
    // what a clipping ancestor leaves of a box. A box that scrolls hides nothing for good, and an absolutely placed child is not clipped by an ancestor that does not contain it.
    const cut = (v) => v === 'hidden' || v === 'clip'
    const painted = (el) => {
      let { left, right, top, bottom } = el.getBoundingClientRect()
      let pos = getComputedStyle(el).position
      for (let a = el.parentElement; a && a !== main && pos !== 'fixed'; a = a.parentElement) {
        const s = getComputedStyle(a), c = a.getBoundingClientRect()
        if (pos === 'absolute' && s.position === 'static' && s.transform === 'none' && s.translate === 'none') continue
        pos = s.position
        if (cut(s.overflowX)) { left = Math.max(left, c.left); right = Math.min(right, c.right) }
        if (cut(s.overflowY)) { top = Math.max(top, c.top); bottom = Math.min(bottom, c.bottom) }
      }
      return right - left >= 1 && bottom - top >= 1
    }
    return [main, ...main.querySelectorAll('*')].filter((el) => !(el.parentElement && el.parentElement.closest('svg'))).map((el) => {
      const r = el.getBoundingClientRect(), p = (el === main ? el : el.parentElement).getBoundingClientRect()
      // where an element's own words start inside it: a label pushed out of a clipped button moves no box
      let wx, wy
      const n = [...el.childNodes].find((n) => n.nodeType === 3 && n.nodeValue.trim())
      if (n && !clear(el) && parseFloat(getComputedStyle(el).fontSize) >= 2) {
        const range = document.createRange(); range.selectNodeContents(n)
        const t = range.getBoundingClientRect()
        wx = Math.round(t.left - r.left); wy = Math.round(t.top - r.top)
      }
      return { d: !!el.closest('dialog[id$=".sheet"]'), wx, wy, t: el.tagName.toLowerCase(), w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left - p.left), y: Math.round(r.top - p.top), s: (r.width > 1 || r.height > 1) && el.checkVisibility() && !noInk.has(el) && painted(el), txt: (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 18) }
    })
  }
  finish()
  const state = () => JSON.stringify(measure()) + main.outerHTML
  const scopes = [{ name: 'rest', els: measure() }]
  const still = []
  const controls = () => [...main.querySelectorAll('[data-s-on], button[command="toggle-popover"]')].filter((el) => {
    const v = el.getAttribute('data-s-on') || ''
    // a control shown only on hover (opacity 0 at rest) is clicked too
    return (el.getAttribute('command') === 'toggle-popover' || /(^| )click:(toggle|set):/.test(v)) && el.checkVisibility({ visibilityProperty: true })
  })
  // a control a click brought into view (a folder in a folder) is clicked too, while its parent is open
  const visit = (list, path) => {
    for (const el of list) {
      const popover = el.getAttribute('command') === 'toggle-popover'
      const v = el.getAttribute('data-s-on') || el.getAttribute('commandfor')
      const seen = controls()
      const before = state()
      el.click(); finish()
      const name = path + 'click#' + scopes.length + ' ' + v.slice(0, 40)
      // a set to the value already held changes nothing by design
      if (state() === before && !/(^| )click:set:/.test(v)) still.push(name)
      scopes.push({ name, els: measure() })
      if (!popover && /(^| )click:toggle:/.test(v)) visit(controls().filter((c) => !seen.includes(c)), name + ' > ')
      if (popover || !/(^| )click:set:/.test(v)) { el.click(); finish() }
    }
  }
  if (${clickToo}) visit(controls(), '')
  return { scopes, still }
})()`

const byBlock = (o: Record<string, number>): Record<string, number> => Object.fromEntries(Object.entries(o).map(([n, v]) => [n === 'sidebar' ? 'shadcn.sidebar' : `shadcn.sidebar-${n}`, v]))
/** the fewest elements a screen shows at rest, in every look of its block: a screen that draws little compares little */
const SHOWN = byBlock({ sidebar: 30, '01': 90, '02': 110, '03': 100, '04': 95, '05': 90, '06': 55, '07': 100, '08': 110, '09': 110, '10': 160, '11': 110, '13': 4, '14': 95, '16': 115 })
/** the fewest states a screen's clicks must reach (every composition of the block, but the `none` looks, which have no control): a walk blind to core's controls reaches the menu openers only */
const STATES = byBlock({ sidebar: 2, '01': 3, '02': 8, '03': 2, '04': 2, '05': 7, '06': 6, '07': 11, '08': 10, '09': 8, '10': 19, '11': 10, '13': 0, '14': 2, '16': 9 })
/** the fewest elements the phone's sheet shows (sidebar-13 has none) */
const IN_SHEET = byBlock({ sidebar: 25, '01': 70, '02': 75, '03': 80, '04': 80, '05': 75, '06': 35, '07': 80, '08': 90, '09': 25, '10': 130, '11': 90, '14': 75, '16': 90 })
type El = { d: boolean; wx?: number; wy?: number; t: string; w: number; h: number; x: number; y: number; s: boolean; txt: string }
type Scope = { name: string; els: El[] }

function differences(centred: Scope[], bare: Scope[], long: boolean): string[] {
  const hits: string[] = []
  const atRest = new Set<string>()
  if (centred.length !== bare.length) hits.push(`CLICKS ${bare.length - 1} -> ${centred.length - 1}`)
  for (let k = 0; k < Math.min(centred.length, bare.length); k++) {
    const x = centred[k], y = bare[k]
    if (x.els.length !== y.els.length) {
      hits.push(`${x.name}: COUNT ${y.els.length} -> ${x.els.length}`)
      continue
    }
    x.els.forEach((p, i) => {
      const q = y.els[i]
      if (!p.s && !q.s) return
      if (long) {
        if (p.w > q.w + 1) hits.push(`${x.name} ${p.t} "${p.txt}": wider ${q.w} -> ${p.w}`)
        return
      }
      // a screen reader's words: a box one pixel high or wide on both sides has no ink
      if (/^(p|span|h[1-6])$/.test(p.t) && Math.min(p.w, p.h) <= 1 && Math.min(q.w, q.h) <= 1) return
      const what: string[] = []
      if (p.s !== q.s) what.push(`shown ${q.s} -> ${p.s}`)
      if (Math.abs(p.w - q.w) > 1 || Math.abs(p.h - q.h) > 1) what.push(`size ${q.w}x${q.h} -> ${p.w}x${p.h}`)
      if (Math.abs(p.x - q.x) > 1 || Math.abs(p.y - q.y) > 1) what.push(`place ${q.x},${q.y} -> ${p.x},${p.y}`)
      if (p.wx !== undefined && q.wx !== undefined && (Math.abs(p.wx - q.wx) > 1 || Math.abs(p.wy! - q.wy!) > 1)) what.push(`words ${q.wx},${q.wy} -> ${p.wx},${p.wy}`)
      if (!what.length) return
      const key = `${i}:${what.join('; ')}`
      if (k === 0) atRest.add(key)
      else if (atRest.has(key)) return
      hits.push(`${x.name} ${p.t} "${p.txt}": ${what.join('; ')}`)
    })
  }
  return hits
}

for (const style of STYLES) {
  test(`${style}: every look of every sidebar block is the same on a centred site as on a bare one`, { timeout: 600_000 }, async () => {
    const registry = createRegistry()
    const plugin = makePlugin(style)
    registry.use(plugin)
    const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
    const compositions = BLOCKS.flatMap((b) => plugin.blocks!.find((d) => d.id === b)!.looks!.map((l) => [b, l.id] as const))
    assert.equal(compositions.filter(([b]) => b === 'shadcn.sidebar').length, 10, 'the looks of shadcn.sidebar')
    const html = (block: string, variant: string, centre: boolean, long: boolean) => {
      const site = emptySite('Ada', look)
      site.centreMaxWidth = centre
      site.pages[0].root.style = { base: { padding: 0, gap: 0 } }
      const r = insertBlock(registry, block, variant, 'x1')
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      if (long) walk(r.root, (n) => {
        const props = n.props as { label?: string; placeholder?: string } | undefined
        if (n.kind === 'text') n.props = { ...n.props, runs: [{ text: LONG }] }
        if (n.kind === 'button' && props?.label) n.props = { ...n.props, label: LONG }
        if (n.kind === 'field' && props?.label) n.props = { ...n.props, label: LONG.slice(0, 40) }
        // core's cap on a placeholder is shorter than the word
        if (props?.placeholder) n.props = { ...n.props, placeholder: LONG.slice(0, 40) }
      })
      site.pages[0].root.children = [r.root]
      const c = compilePage(site, 'home', { registry })
      assert.ok(c.ok, c.ok ? '' : JSON.stringify(c))
      return c.html
    }
    const dir = await mkdtemp(join(tmpdir(), 'culm-sidebar-centred-'))
    let page: Page | undefined
    const failed: string[] = []
    let elements = 0, clicks = 0
    const shownAt: string[] = []
    try {
      for (const [block, variant, long] of compositions.flatMap(([b, v]) => [[b, v, false], [b, v, true]] as const)) {
        const id = variant === 'default' ? block : `${block} ${variant}`
        const name = long ? `${id} (long words)` : id
        assert.notEqual(html(block, variant, true, long), html(block, variant, false, long), `${name}: the two sites compile to one page`)
        const got: Scope[][] = []
        for (const centre of [true, false]) {
          const file = join(dir, `${block}-${variant}-${centre}-${long}.html`)
          await writeFile(file, html(block, variant, centre, long))
          const url = pathToFileURL(file).href
          const at = async (width: number) => {
            if (!page) page = await openPage(url, width, 800)
            await page.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false })
            await page.send('Page.navigate', { url: `${url}?${width}` })
            // the old document answers for a moment after a navigation
            let there = false
            for (let i = 0; i < 1200 && !there; i++) {
              there = await page.eval<boolean>(`location.href === ${JSON.stringify(`${url}?${width}`)} && document.readyState === 'complete'`).catch(() => false)
              if (!there) await new Promise((r) => setTimeout(r, 25))
            }
            assert.ok(there, `${name}: ${url} did not load in 30 s`)
          }
          await at(1280)
          const m = await page!.eval<{ scopes: Scope[]; still: string[] }>(measureScript())
          assert.deepEqual(m.still, [], `${name}: a click changed nothing`)
          // the phone: the sheet with its own copy of the sidebar, opened by the trigger
          await at(390)
          const sheet = await page!.eval<boolean>(`(() => { const b = [...document.querySelectorAll('button[commandfor$=".sheet"]')].find((e) => e.checkVisibility()); b?.click(); return !!document.querySelector('dialog[id$=".sheet"]:modal') })()`)
          assert.equal(sheet, /sidebar-none|floating-none|inset-none|sidebar-13/.test(id) ? false : true, `${name}: the phone sheet`)
          if (sheet) {
            const phone = await page!.eval<{ scopes: Scope[] }>(measureScript(false))
            m.scopes.push({ name: 'phone sheet', els: phone.scopes[0].els })
          }
          const states = m.scopes.length - 1 - (sheet ? 1 : 0)
          const floor = variant.endsWith('-none') ? 0 : (STATES[block] ?? Infinity)
          assert.ok(states >= floor, `${name}: ${states} states after rest, fewer than ${floor}`)
          if (sheet) {
            const inSheet = m.scopes.at(-1)!.els.filter((e) => e.s && e.d).length
            assert.ok(inSheet >= (IN_SHEET[block] ?? Infinity), `${name}: ${inSheet} elements shown in the phone sheet, fewer than ${IN_SHEET[block]}`)
          }
          got.push(m.scopes)
        }
        const [c, b] = got
        const shown = c[0].els.filter((e) => e.s).length
        shownAt.push(`'${name}': ${shown}`)
        assert.ok(shown >= (SHOWN[block] ?? Infinity), `${name}: ${shown} elements shown at rest, fewer than ${SHOWN[block]}`)
        elements += c.reduce((n, s) => n + s.els.length, 0)
        clicks += c.length - 1
        failed.push(...differences(c, b, long).map((h) => `${name} ${h}`))
      }
    } finally {
      await page?.close()
      await rm(dir, { recursive: true, force: true })
    }
    console.log(`SHOWN ${style}: ${shownAt.join(' ')}`)
    console.log(`COVERAGE ${style}: ${compositions.length} compositions, ${clicks} states after rest, ${elements} element measurements, ${failed.length} differences`)
    // the whole list in the file named by CULM_CENTRED_OUT: the assert message is cut
    if (process.env.CULM_CENTRED_OUT) await writeFile(`${process.env.CULM_CENTRED_OUT}.${style}`, failed.join('\n') + '\n')
    assert.deepEqual(failed.slice(0, 40), [], `${failed.length} differences`)
  })
}
