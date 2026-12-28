import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { openPage, type Page } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { refPage } from './exact-sidebar.ts'

// The text test of the sidebar screens: for every visible text, placeholder and icon of a screen, in a style, light and dark, open and collapsed, the computed colour, size, weight and line height of the Culm element against the reference page's element. The pixel pins hide a wrong text colour (a title in `primary` for the sidebar's foreground is a few hundred pixels); this finds it by name.
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Run in a page: wait until a scheme switch is really done, so that no colour is read part-way (a fixed wait did, under load). Frames run, then every animation that ends is finished, until a round finds none: finishing a parent's colour can start a child's transition. */
const SETTLE = `(async () => {
  const frame = () => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('no frame in 10 s')), 10000); requestAnimationFrame(() => { clearTimeout(t); ok() }) })
  for (let round = 0; round < 20; round++) {
    await frame()
    await frame()
    const running = document.getAnimations().filter((a) => a.playState !== 'finished' && a.effect.getComputedTiming().endTime !== Infinity)
    if (!running.length) return true
    for (const a of running) a.finish()
  }
  throw new Error('the page still animates after 20 rounds')
})()`

/** Run in a page: every visible text, placeholder and icon with its computed look (colours as sRGB through a canvas, the opacity of its ancestors folded into the alpha). */
export const probe = (scope?: string) => `(() => {
  const ROOT = ${scope ? `document.querySelector(${JSON.stringify(scope)})` : 'document.body'}
  const rb = ROOT.getBoundingClientRect()
  const cv = document.createElement('canvas'); cv.width = cv.height = 1
  const cx = cv.getContext('2d', { willReadFrequently: true })
  const rgba = (s, extra = 1) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = s; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], Math.round(d[3] / 255 * extra * 100) / 100] }
  const opac = (el) => { let o = 1; for (let a = el; a; a = a.parentElement) o *= +getComputedStyle(a).opacity; return o }
  const shown = (el) => { for (let a = el; a; a = a.parentElement) { const s = getComputedStyle(a); if (s.display === 'none' || s.visibility === 'hidden' || a.matches('[popover]:not(:popover-open), script, style')) return false } return true }
  // the part of a box that no ancestor clips away (overflow clip, hidden or scrolling: a row below a scrolling column's fold is not on the screen)
  const visibleRect = (el, r) => {
    let l = r.left, t = r.top, rt = r.right, b = r.bottom
    for (let a = el; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a)
      if (!/(clip|hidden|auto|scroll)/.test(s.overflowX + s.overflowY)) continue
      const q = a.getBoundingClientRect()
      if (/(clip|hidden|auto|scroll)/.test(s.overflowX)) { l = Math.max(l, q.left); rt = Math.min(rt, q.right) }
      if (/(clip|hidden|auto|scroll)/.test(s.overflowY)) { t = Math.max(t, q.top); b = Math.min(b, q.bottom) }
    }
    return { w: rt - l, h: b - t, l, t }
  }
  const lh = (cs) => cs.lineHeight === 'normal' ? 'normal' : Math.round(parseFloat(cs.lineHeight) * 100) / 100
  const out = []
  const walker = document.createTreeWalker(ROOT, NodeFilter.SHOW_TEXT)
  for (let n; (n = walker.nextNode()); ) {
    const el = n.parentElement
    // words broken by a <br> are one text (sidebar-09's teaser: the reference keeps the newline in one node)
    const br = !!el.querySelector(':scope > br')
    if (br && n !== [...el.childNodes].find((c) => c.nodeType === 3)) continue
    const key = (br ? [...el.childNodes].map((c) => c.nodeName === 'BR' ? ' ' : c.textContent).join('') : n.textContent).replace(/\\s+/g, ' ').trim(); if (!key) continue
    if (!shown(el)) continue
    const o = opac(el); if (o < 0.05) continue
    const range = document.createRange(); range.selectNodeContents(n); const r = range.getBoundingClientRect(); if (!r.width) continue
    const v = visibleRect(el, r); if (v.w < 2 || v.h < 2 || v.l + v.w < 0 || v.t + v.h < 0 || v.l >= innerWidth) continue
    const cs = getComputedStyle(el)
    const svg = el instanceof SVGElement
    out.push({ kind: 'text', key, rx: Math.round((r.left - rb.left) * 10) / 10, ry: Math.round((r.top - rb.top) * 10) / 10, cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2), color: rgba(svg ? cs.fill : cs.color, o), size: parseFloat(cs.fontSize), weight: cs.fontWeight, lh: svg ? 'svg' : lh(cs), vw: Math.round(v.w) })
  }
  for (const i of ROOT.querySelectorAll('input[placeholder], textarea[placeholder]')) {
    if (!shown(i)) continue
    const o = opac(i); const r = i.getBoundingClientRect(); if (!r.width || o < 0.05) continue
    const cs = getComputedStyle(i), ph = getComputedStyle(i, '::placeholder')
    out.push({ kind: 'placeholder', key: i.getAttribute('placeholder'), color: rgba(ph.color, o * (+ph.opacity || 1)), size: parseFloat(cs.fontSize), weight: cs.fontWeight, lh: lh(cs) })
  }
  for (const s of ROOT.querySelectorAll('svg')) {
    if (!shown(s)) continue
    const o = opac(s); const r = s.getBoundingClientRect(); if (!r.width || o < 0.05) continue
    const v = visibleRect(s, r); if (v.w < 2 || v.h < 2 || v.l + v.w < 0 || v.t + v.h < 0 || v.l >= innerWidth) continue
    const ds = [...s.querySelectorAll('path')].map((p) => p.getAttribute('d')).join('|')
    // only drawn strokes are icons: the kit's own fills (a box, the rail's strip) are not in the reference as svgs
    const g = [...s.querySelectorAll('path,circle,rect,line,polyline')].find((e) => getComputedStyle(e).stroke !== 'none')
    if (!g) continue
    const cs = getComputedStyle(g)
    const vb = (s.getAttribute('viewBox') || '0 0 24 24').split(/[ ,]+/).map(Number)
    // the drawing itself, as points every quarter unit of a 24 box: the kit writes one path where lucide has lines, rects and circles, so the path data cannot be compared as words
    const shape = []
    for (const e of s.querySelectorAll('path,circle,rect,line,polyline,polygon,ellipse')) {
      // each subpath is walked from its own start: lucide's dots are .01 long, and a walk of the whole path steps over them
      const d = e.getAttribute('d')
      const parts = d ? d.split(/(?=M)/).map((part) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', part); return p }) : [e]
      for (const part of parts) for (let at = 0, len = part.getTotalLength(); ; at += 0.25) {
        // through the screen's matrix, so a turn (CSS rotate, a transform) is part of the drawing; then back to a 24 box round the icon's middle
        const q = part.getPointAtLength(Math.min(at, len)).matrixTransform(e.getScreenCTM())
        shape.push([Math.round((q.x - r.left - r.width / 2) * 2400 / r.width + 1200) / 100, Math.round((q.y - r.top - r.height / 2) * 2400 / r.width + 1200) / 100])
        if (at >= len) break
      }
    }
    out.push({ kind: 'icon', shape, key: ds, rx: Math.round((r.left - rb.left) * 10) / 10, ry: Math.round((r.top - rb.top) * 10) / 10, cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2), color: rgba(cs.stroke, o * (+cs.strokeOpacity || 1)), size: Math.round(r.width * 2) / 2, weight: String(Math.round(parseFloat(cs.strokeWidth) * r.width / (vb[2] || 24) * 100) / 100), lh: Math.round(r.height * 2) / 2 })
  }
  return out
})()`

type Item = { kind: 'text' | 'placeholder' | 'icon'; shape?: [number, number][]; key: string; cx?: number; cy?: number; rx?: number; ry?: number; color: number[]; size: number; weight: string; lh: number | string; vw?: number }

/** how far, in units of a 24 box, the farthest point of one drawing is from the other drawing */
const apart = (a: [number, number][], b: [number, number][]) => Math.max(...[[a, b], [b, a]].map(([from, to]) => Math.max(0, ...from.map(([x, y]) => Math.min(...to.map(([u, v]) => Math.hypot(x - u, y - v)))))))

/** Pair the two lists (kind, key, occurrence) and say what differs. A reference item the page does not draw is a fault; the kit's own extras (its shapes, an icon the reference draws with another path) are not. */
export function diff(ref: Item[], got: Item[], o: { positions?: boolean; /** gap sidebar-chevron-turn: Nova's and Rhea's sidebar-10 and -11, where shadcn's chevrons never turn and the kit's open ones do */ turned?: boolean } = {}): string[] {
  const out: string[] = []
  const g = new Map<string, Item[]>()
  for (const i of got) { const k = `${i.kind}|${i.key}`; g.set(k, [...(g.get(k) ?? []), i]) }
  const seen = new Map<string, number>()
  const used = new Set<Item>()
  for (const r of ref) {
    const k = `${r.kind}|${r.key}`
    const n = seen.get(k) ?? 0
    seen.set(k, n + 1)
    // icons are paired by place (the kit draws one path where lucide has several): the nearest unused stroke within 14 px
    let c = r.kind === 'icon' || (r.kind === 'text' && (g.get(k)?.length ?? 0) > 1) ? undefined : g.get(k)?.[n]
    if (r.kind === 'text' && !c && (g.get(k)?.length ?? 0) > 1) {
      // the same words twice on a page (a breadcrumb link and a row): the nearest unused one
      let best = Infinity
      for (const i of g.get(k)!) if (!used.has(i)) { const d = o.positions ? Math.hypot(i.rx! - r.rx!, i.ry! - r.ry!) : Math.hypot(i.cx! - r.cx!, i.cy! - r.cy!); if (d < best) { best = d; c = i } }
      if (c) used.add(c)
    }
    if (r.kind === 'icon') {
      let best = 14
      for (const i of got) if (i.kind === 'icon' && !used.has(i)) { const d = o.positions ? Math.hypot(i.rx! - r.rx!, i.ry! - r.ry!) : Math.hypot(i.cx! - r.cx!, i.cy! - r.cy!); if (d < best) { best = d; c = i } }
      if (c) used.add(c)
    }
    const name = r.kind === 'icon' ? `icon ${JSON.stringify(r.key.slice(0, 24))} at ${r.cx},${r.cy}` : `${r.kind} ${JSON.stringify(r.key)}${n ? ` #${n + 1}` : ''}`
    if (!c) { out.push(`${name}: missing`); continue }
    const rc = r.color, cc = c.color
    // an icon is paired by place, which says nothing of which icon it is (a menu with a wrong logo passed)
    if (r.kind === 'icon') {
      let d = apart(r.shape!, c.shape!)
      // the named gap alone: shadcn's still chevron-right, the kit's the same turned 90 degrees
      if (d > 0.6 && o.turned && r.key === 'm9 18 6-6-6-6') d = Math.min(d, apart(r.shape!, c.shape!.map(([x, y]) => [y, 24 - x])))
      if (d > 0.6) out.push(`${name}: another drawing (${d.toFixed(1)} of 24 apart)`)
    }
    if (Math.abs(rc[0] - cc[0]) > 1 || Math.abs(rc[1] - cc[1]) > 1 || Math.abs(rc[2] - cc[2]) > 1 || Math.abs(rc[3] - cc[3]) > 0.03) out.push(`${name}: colour ${cc.join(',')} for ${rc.join(',')}`)
    const names = r.kind === 'icon' ? ['size', 'stroke', 'height'] : ['size', 'weight', 'line height']
    // inside a menu: where it is in the panel (an icon is paired by place, so its position can only be checked against its neighbour's: the nearest within 14 px is the one)
    if (o.positions && r.kind !== 'icon' && (Math.abs(r.rx! - c.rx!) > 1.5 || Math.abs(r.ry! - c.ry!) > 1.5)) out.push(`${name}: at ${c.rx},${c.ry} for ${r.rx},${r.ry}`)
    if (o.positions && r.kind === 'icon' && (Math.abs(r.rx! - c.rx!) > 1.5 || Math.abs(r.ry! - c.ry!) > 1.5)) out.push(`${name}: at ${c.rx},${c.ry} for ${r.rx},${r.ry}`)
    // a text the kit cuts off shows less of itself than shadcn's (a text's look alone does not see it: mail subjects cut to 40 px passed)
    if (r.kind === 'text' && c.vw! < r.vw! * 0.75) out.push(`${name}: cut, ${c.vw} px shown for ${r.vw}`)
    if (Math.abs(r.size - c.size) > 0.5) out.push(`${name}: ${names[0]} ${c.size} for ${r.size}`)
    if (r.kind === 'icon' ? Math.abs(+r.weight - +c.weight) > 0.15 : String(r.weight) !== String(c.weight)) out.push(`${name}: ${names[1]} ${c.weight} for ${r.weight}`)
    if (r.lh === 'svg' || c.lh === 'svg') { /* an svg text has no line box */ } else if (typeof r.lh === 'number' && typeof c.lh === 'number' ? Math.abs(r.lh - c.lh) > 0.5 : r.lh !== c.lh) out.push(`${name}: ${names[2]} ${c.lh} for ${r.lh}`)
  }
  return out
}

/** The kit's page of a block in a style, a page opener and a reader (colour, size, weight and line height of what a page shows). */
function harness(style: StyleName) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const html = (block: string) => {
    const site = emptySite('Ada', look)
    site.pages[0].root.style = { base: { padding: 0, gap: 0 } }
    const r = insertBlock(registry, block, 'default', 'x1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    site.pages[0].root.children = [r.root]
    const c = compilePage(site, 'home', { registry })
    assert.ok(c.ok, c.ok ? '' : JSON.stringify(c))
    return c.html
  }
  async function open(page: string, fn: (p: Page) => Promise<void>) {
    const dir = await mkdtemp(join(tmpdir(), 'culm-text-'))
    await writeFile(join(dir, 'p.html'), page)
    const p = await openPage(pathToFileURL(join(dir, 'p.html')).href, 1280, 900)
    try {
      await wait(300)
      await fn(p)
    } finally {
      await p.close()
      await rm(dir, { recursive: true, force: true })
    }
  }
  const read = async (p: Page, scheme: 'light' | 'dark') => {
    await p.setScheme(scheme)
    await p.eval(SETTLE)
    return p.eval<Item[]>(probe())
  }
  return { html, open, read }
}

/** sidebar-10's long names end their ellipsis at a word, so less of them is shown than shadcn's cut at a letter (gap sidebar-truncate): which ones depends on the style's row padding. */
export const longNames = (...names: string[]) => ['light', 'dark'].flatMap((s) => names.map((n) => `sidebar-10 open ${s}: text "${n}": cut,`))

/** `known`: a difference that is understood and stated (a gap), as `<block> <state> <scheme>: <message>` prefixes; each must still occur, so the list only goes down. */
export function sidebarText(style: StyleName, blocks: string[], known: string[] = []) {
  const { html, open, read } = harness(style)
  const found: string[] = []
  const screen = 'main > div > :nth-child(1)'
  for (const block of blocks) {
    const name = block.replace('shadcn.', '')
    test(`${style} ${block}: every text, placeholder and icon has shadcn's colour, size, weight and line height (light and dark, open and collapsed)`, { timeout: 300_000 }, async () => {
      const refs: Record<string, Item[]> = {}
      for (const state of ['open', 'collapsed']) {
        await open(await refPage(style, state === 'open' ? name : `${name}-collapsed`), async (p) => {
          for (const s of ['light', 'dark'] as const) refs[`${state} ${s}`] = await read(p, s)
        })
      }
      const faults: string[] = []
      await open(html(block), async (p) => {
        for (const state of ['open', 'collapsed']) {
          if (state === 'collapsed') {
            const r = await p.eval<{ x: number; y: number }>(`(() => { const b = document.querySelector('${screen} > :${block === 'shadcn.sidebar-16' ? 'first-child' : 'nth-child(2)'} button[data-s-on="click:toggle:shown"]').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
            await p.click(r.x, r.y)
            await p.click(1, 1)
            await wait(700)
          }
          for (const s of ['light', 'dark'] as const) {
            const got = await read(p, s)
            assert.ok(refs[`${state} ${s}`].length >= 3, `the reference page has its texts: ${refs[`${state} ${s}`].length}`)
            for (const f of diff(refs[`${state} ${s}`], got, { turned: style !== 'new-york' && /-1[01]$/.test(block) })) faults.push(`${name} ${state} ${s}: ${f}`)
          }
        }
      })
      const left = faults.filter((f) => !known.some((k) => f.startsWith(k)))
      found.push(...faults)
      assert.deepEqual(left, [])
    })
  }
  test(`${style}: a read taken while transitions crawl sees the colours they end at`, { timeout: 120_000 }, async () => {
    await open(html('shadcn.sidebar-16'), async (p) => {
      const want = await read(p, 'dark')
      await read(p, 'light')
      // a loaded machine, without the load: a 200 ms fade takes 20 s
      await p.send('Animation.enable')
      await p.send('Animation.setPlaybackRate', { playbackRate: 0.01 })
      const got = await read(p, 'dark')
      assert.ok(want.length > 20, `${want.length} items`)
      assert.deepEqual(got.map((i) => [i.key, i.color]), want.map((i) => [i.key, i.color]))
    })
  })
  test(`${style}: every known difference still occurs (the list only goes down)`, () => {
    for (const k of known) assert.ok(found.some((f) => f.startsWith(k)), `no longer found: ${k}`)
  })
}

/** sidebar-13 (a sidebar in a dialog): the closed page, then the open dialog (a click on its trigger), against shadcn's two pages. */
export function sidebarTextDialog(style: StyleName, known: string[] = []) {
  const { html, open, read } = harness(style)
  test(`${style} shadcn.sidebar-13: every text, placeholder and icon has shadcn's colour, size, weight and line height (light and dark, the page and the open dialog)`, { timeout: 300_000 }, async () => {
    const refs: Record<string, Item[]> = {}
    for (const [state, name] of [['closed', 'sidebar-13'], ['open', 'sidebar-13-open']]) {
      await open(await refPage(style, name), async (p) => {
        for (const s of ['light', 'dark'] as const) refs[`${state} ${s}`] = await read(p, s)
      })
    }
    const faults: string[] = []
    await open(html('shadcn.sidebar-13'), async (p) => {
      for (const state of ['closed', 'open']) {
        if (state === 'open') {
          const r = await p.eval<{ x: number; y: number }>(`(() => { const b = document.querySelector('main > div > :nth-child(1) > button').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
          await p.click(r.x, r.y)
          await p.hover(1, 1)
          await wait(900)
        }
        for (const s of ['light', 'dark'] as const) {
          const got = await read(p, s)
          assert.ok(refs[`${state} ${s}`].length >= 1, `the reference page has its texts: ${refs[`${state} ${s}`].length}`)
          for (const f of diff(refs[`${state} ${s}`], got)) faults.push(`sidebar-13 ${state} ${s}: ${f}`)
        }
      }
    })
    assert.deepEqual(faults.filter((f) => !known.some((k) => f.startsWith(k))), [])
  })
}
