import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { openPage, type Page } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import { STYLES } from '../src/styles/index.ts'

// Every `culm init` site sets `centreMaxWidth`; the exact specs' page does not, and core compiles another css with it (dist/compile/styles.js: `min-width: min-content` on a text item, among others).
// So each sidebar screen is built both ways and every element's size and place compared at 1280 px, at rest and after each visible click control and menu opener.
// The demo's own words fit their rows, so each screen that holds them is built once more with a long address and a long one-word name (both can be a user's settings). The bare page is the one the exact specs pin against shadcn.
const BLOCKS = ['sidebar', ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 16].map((n) => `sidebar-${String(n).padStart(2, '0')}`)].map((n) => `shadcn.${n}`)

const LONG: [string, string][] = [['m@example.com', 'bartholomew.featherstonehaugh@example.com'], ['Design Engineering', 'Internationalizationandlocalization'], ['"shadcn"', '"Wolfeschlegelsteinhausenbergerdorff"']]

// `zeroBox`: sidebar-09 only, see `painted`
const measureScript = (zeroBox: boolean) => `(() => {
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
    // A named exception, "unpainted", for sidebar-09's closed mail list alone (zeroBox): it is 0 px wide, and its words still size differently in it on the two sites (80 element differences after a click on its rail or trigger).
    // Proof that nothing of it shows: screenshots of the two closed pages differ in 0 pixels, in the three styles, closed by either control (2026-12-27).
    const cut = (v) => v === 'hidden' || v === 'clip'
    const painted = (el) => {
      let { left, right, top, bottom } = el.getBoundingClientRect()
      let pos = getComputedStyle(el).position
      for (let a = el.parentElement; a && a !== main && pos !== 'fixed'; a = a.parentElement) {
        const s = getComputedStyle(a), c = a.getBoundingClientRect()
        if (pos === 'absolute' && s.position === 'static' && s.transform === 'none' && s.translate === 'none') continue
        pos = s.position
        if (${zeroBox} && c.width < 1 && cut(s.overflowX)) return false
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
      return { wx, wy, t: el.tagName.toLowerCase(), w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left - p.left), y: Math.round(r.top - p.top), s: (r.width > 1 || r.height > 1) && el.checkVisibility() && !noInk.has(el) && painted(el), txt: (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 18) }
    })
  }
  finish()
  const state = () => JSON.stringify(measure()) + main.outerHTML
  const scopes = [{ name: 'rest', els: measure() }]
  const still = []
  for (const el of main.querySelectorAll('[data-s-on], button[command="toggle-popover"]')) {
    const popover = el.getAttribute('command') === 'toggle-popover'
    const v = el.getAttribute('data-s-on') || el.getAttribute('commandfor')
    if (!(popover || /(^| )click:(toggle|set):/.test(v)) || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
    const before = state()
    el.click(); finish()
    const name = 'click#' + scopes.length + ' ' + v.slice(0, 40)
    // a set to the value already held changes nothing by design
    if (state() === before && !/(^| )click:set:/.test(v)) still.push(name)
    scopes.push({ name, els: measure() })
    if (popover || !/(^| )click:set:/.test(v)) { el.click(); finish() }
  }
  return { scopes, still }
})()`

/** the fewest elements a screen shows at rest: a screen that draws little compares little */
const SHOWN: Record<string, number> = Object.fromEntries(Object.entries({ sidebar: 30, '01': 90, '02': 110, '03': 100, '04': 95, '05': 90, '06': 55, '07': 100, '08': 110, '09': 110, '10': 160, '11': 110, '13': 4, '14': 95, '16': 115 }).map(([n, v]) => [n === 'sidebar' ? 'shadcn.sidebar' : `shadcn.sidebar-${n}`, v]))

type El = { wx?: number; wy?: number; t: string; w: number; h: number; x: number; y: number; s: boolean; txt: string }
type Scope = { name: string; els: El[] }

function differences(centred: Scope[], bare: Scope[]): string[] {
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
  test(`${style}: every sidebar screen is the same on a centred site as on a bare one, at rest and after each click`, { timeout: 600_000 }, async () => {
    const registry = createRegistry()
    const plugin = makePlugin(style)
    registry.use(plugin)
    const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
    const html = (block: string, centre: boolean, long: boolean) => {
      const site = emptySite('Ada', look)
      site.centreMaxWidth = centre
      site.pages[0].root.style = { base: { padding: 0, gap: 0 } }
      const r = insertBlock(registry, block, 'default', 'x1')
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      let tree = JSON.stringify(r.root)
      if (long) for (const [a, b] of LONG) tree = tree.replaceAll(a, b)
      site.pages[0].root.children = [JSON.parse(tree)]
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
      for (const [block, long] of BLOCKS.flatMap((b) => [[b, false], [b, true]] as const)) {
        if (long && html(block, false, true) === html(block, false, false)) continue
        const name = long ? `${block} (long words)` : block
        assert.notEqual(html(block, true, long), html(block, false, long), `${name}: the two sites compile to one page`)
        const got: Scope[][] = []
        for (const centre of [true, false]) {
          const file = join(dir, `${block}-${centre}-${long}.html`)
          await writeFile(file, html(block, centre, long))
          const url = pathToFileURL(file).href
          if (!page) page = await openPage(url, 1280, 800)
          else await page.send('Page.navigate', { url })
          // the old document answers for a moment after a navigation
          let there = false
          for (let i = 0; i < 1200 && !there; i++) {
            there = await page.eval<boolean>(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete'`).catch(() => false)
            if (!there) await new Promise((r) => setTimeout(r, 25))
          }
          assert.ok(there, `${name}: ${url} did not load in 30 s`)
          const m = await page.eval<{ scopes: Scope[]; still: string[] }>(measureScript(block === 'shadcn.sidebar-09'))
          assert.deepEqual(m.still, [], `${name}: a click changed nothing`)
          got.push(m.scopes)
        }
        const [c, b] = got
        const shown = c[0].els.filter((e) => e.s).length
        shownAt.push(`${name}=${shown}`)
        assert.ok(shown >= (SHOWN[block] ?? 0), `${name}: ${shown} elements shown at rest, fewer than ${SHOWN[block]}`)
        elements += c.reduce((n, s) => n + s.els.length, 0)
        clicks += c.length - 1
        failed.push(...differences(c, b).map((h) => `${name} ${h}`))
      }
    } finally {
      await page?.close()
      await rm(dir, { recursive: true, force: true })
    }
    console.log(`SHOWN ${style}: ${shownAt.join(' ')}`)
    console.log(`COVERAGE ${style}: ${BLOCKS.length} screens, ${clicks} controls clicked, ${elements} element measurements, ${failed.length} differences`)
    // the whole list in the file named by CULM_CENTRED_OUT: the assert message is cut
    if (process.env.CULM_CENTRED_OUT) await writeFile(`${process.env.CULM_CENTRED_OUT}.${style}`, failed.join('\n') + '\n')
    assert.ok(clicks > 0, 'no control was clicked')
    assert.deepEqual(failed.slice(0, 40), [], `${failed.length} differences`)
  })
}
