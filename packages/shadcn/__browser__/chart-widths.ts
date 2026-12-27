// What a cartesian chart must be at ANY card width, asserted from the DOM (task-w3-charts-pilot.md, round 2). recharts re-lays out: the margins are px, the plot fills the container, the labels are 12 px text centred on their point or band. The ideal is computed from the card's own box, so the same check runs on any recipe (and in WebKit: `PROBE` is plain JS).
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import assert from 'node:assert/strict'
import ui from '../src/index.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

/** Content widths of the check (the card is 50 px wider: 1 px border and 24 px padding a side). 292 and 398 are the two the first recipe drew exactly; the rest are what a gallery of three cards in a row and a wide card give. */
export const CONTENT_WIDTHS = [250, 292, 320, 342, 370, 398, 448, 520, 640]

export type Kind = { block: string; look: string; labels: string[]; margin: number; mode: 'points' | 'bands'; grid: boolean }
export const KINDS: Record<string, Kind> = {
  area: { block: 'shadcn.chart-area-default', look: 'default', labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], margin: 12, mode: 'points', grid: true },
  line: { block: 'shadcn.chart-line-dots', look: 'default', labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], margin: 12, mode: 'points', grid: true },
  bar: { block: 'shadcn.chart-bar-multiple', look: 'default', labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], margin: 5, mode: 'bands', grid: true },
  'bar-default': { block: 'shadcn.chart-bar-default', look: 'default', labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], margin: 5, mode: 'bands', grid: true },
  'line-default': { block: 'shadcn.chart-line-default', look: 'default', labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], margin: 12, mode: 'points', grid: true },
  'bar-label': { block: 'shadcn.chart-bar-label', look: 'default', labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], margin: 0, mode: 'bands', grid: true },
  'line-label': { block: 'shadcn.chart-line-label', look: 'default', labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], margin: 12, mode: 'points', grid: true },
  'bar-stacked': { block: 'shadcn.chart-bar-stacked', look: 'default', labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], margin: 5, mode: 'bands', grid: true },
  'area-stacked': { block: 'shadcn.chart-area-stacked', look: 'default', labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], margin: 12, mode: 'points', grid: true },
  'line-multiple': { block: 'shadcn.chart-line-multiple', look: 'default', labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], margin: 12, mode: 'points', grid: true },
  'area-legend': { block: 'shadcn.chart-area-legend', look: 'default', labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], margin: 12, mode: 'points', grid: true },
  'area-icons': { block: 'shadcn.chart-area-icons', look: 'default', labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], margin: 12, mode: 'points', grid: true },
  'line-dots-custom': { block: 'shadcn.chart-line-dots-custom', look: 'default', labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], margin: 12, mode: 'points', grid: true },
  'tooltip-icons': { block: 'shadcn.chart-tooltip-icons', look: 'default', labels: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'], margin: 5, mode: 'bands', grid: false },
  'tooltip-formatter': { block: 'shadcn.chart-tooltip-formatter', look: 'default', labels: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'], margin: 5, mode: 'bands', grid: false },
  'tooltip-advanced': { block: 'shadcn.chart-tooltip-advanced', look: 'default', labels: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'], margin: 5, mode: 'bands', grid: false },
  tooltip: { block: 'shadcn.chart-tooltip-default', look: 'default', labels: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'], margin: 5, mode: 'bands', grid: false },
}

/** A page with one chart card `contentWidth + 50` px wide, at the top of the page column (selector `main > div > :nth-child(1)`). */
export function pageAt(block: string, lookId: string, contentWidth: number, data?: string, bodyFont?: string, rtl?: boolean): string {
  const site = emptySite('Ada', bodyFont ? { ...look, bodyFont: bodyFont as typeof look.bodyFont } : look)
  if (rtl) site.languages = [{ code: 'ar', dir: 'rtl' }]
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  let r = insertBlock(registry, block, lookId, 'c1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  if (data) {
    const a = applySetting(registry, r.root, 'data', data)
    assert.ok(a.ok, a.ok ? '' : JSON.stringify(a))
    r = a
  }
  r.root.style = { ...r.root.style, base: { ...r.root.style!.base, width: { n: contentWidth + 50, unit: 'px' } } }
  root.children = [r.root]
  const compiled = compilePage(site, 'home', { registry, ...(rtl ? { lang: 'ar' } : {}) })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

/** Plain JS (it runs in Chromium and in WebKit): reads the DOM of the card and returns what the checks need. `k` is a Kind. */
export const PROBE = (k: Kind) => `(() => {
  const k = ${JSON.stringify(k)}
  const card = document.querySelector('main > div > :nth-child(1)'), cr = card.getBoundingClientRect()
  const cl = cr.left + 25, cw = cr.width - 50
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 }
  const rectOf = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom } }
  const labels = [...card.querySelectorAll('*')].filter((e) => e.children.length === 0 && k.labels.includes(e.textContent.trim()) && !e.closest('details, table') && vis(e)) // the data table is a clipped 1 px box for a screen reader: its cells have boxes and are not drawn
  const eff = (e) => parseFloat(getComputedStyle(e).fontSize) * (e instanceof SVGElement ? e.getScreenCTM().a : 1)
  const out = { cl, cw, ct: cr.top, labels: labels.map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent.trim(), cx: (r.left + r.right) / 2, size: eff(e), l: r.left, r: r.right } }) }
  // clipping: every drawn part must be inside each ancestor that clips
  const cuts = []
  const clipped = (e, what) => { const r = e.getBoundingClientRect(); for (let a = e.parentElement; a && a !== card; a = a.parentElement) { const o = getComputedStyle(a); if (o.overflow !== 'visible' || o.overflowX !== 'visible') { const b = a.getBoundingClientRect(); if (r.left < b.left - 0.6 || r.right > b.right + 0.6 || r.top < b.top - 0.6 || r.bottom > b.bottom + 0.6) cuts.push(what + ' ' + [r.left - b.left, b.right - r.right].map((n) => n.toFixed(1)).join('/')); break } } }
  const svgs = [...card.querySelectorAll('svg')].filter((s) => vis(s) && s.getBoundingClientRect().width > 100)
  for (const s of svgs) for (const p of s.querySelectorAll('path, circle, text')) clipped(p, p.tagName)
  for (const e of labels) clipped(e, 'label ' + e.textContent.trim())
  out.cuts = cuts
  // the series: the first drawn curve (area, line) or the bars' extent
  const pts = (p) => { const m = p.getScreenCTM(), n = p.getTotalLength(), a = p.getPointAtLength(0), b = p.getPointAtLength(n); const A = new DOMPoint(a.x, a.y).matrixTransform(m), B = new DOMPoint(b.x, b.y).matrixTransform(m); return { l: A.x, r: B.x } }
  const allPaths = svgs.flatMap((s) => [...s.querySelectorAll('path')])
  if (k.mode === 'points') { const curve = allPaths.find((p) => getComputedStyle(p).fill === 'none' && getComputedStyle(p).stroke !== 'none'); if (curve) out.curve = pts(curve) }
  else { const r = svgs.filter((s) => s.getAttribute('role') === 'img').flatMap((s) => [...s.querySelectorAll('path')]).map(rectOf); if (r.length) out.bars = { l: Math.min(...r.map((x) => x.l)), r: Math.max(...r.map((x) => x.r)) } }
  // the grid: every visible <line>
  const lines = [...card.querySelectorAll('svg line')].filter((e) => e.getBoundingClientRect().width > 0).map(rectOf) // a horizontal line has no height
  out.grid = lines.length ? { n: lines.length, l: Math.min(...lines.map((x) => x.l)), r: Math.max(...lines.map((x) => x.r)) } : null
  return JSON.stringify(out)
})()`

type Probe = { cl: number; cw: number; ct: number; labels: { text: string; cx: number; size: number; l: number; r: number }[]; cuts: string[]; curve?: { l: number; r: number }; bars?: { l: number; r: number }; grid: { n: number; l: number; r: number } | null }

/** The problems of one chart at one width, from a probe's answer: [] is right. */
export function problems(k: Kind, p: Probe): string[] {
  const out: string[] = []
  const x0 = p.cl + k.margin
  const w = p.cw - 2 * k.margin
  const n = k.labels.length
  const ideal = (i: number) => (k.mode === 'points' ? x0 + (i * w) / (n - 1) : x0 + ((i + 0.5) * w) / n)
  if (p.labels.length !== n) out.push(`${p.labels.length} labels drawn, ${n} expected`)
  // in the data's order (the DOM's), never sorted by x: a mirrored axis is wrong
  p.labels.forEach((l, i) => {
    if (l.text !== k.labels[i]) out.push(`label ${i} reads ${l.text}, not ${k.labels[i]}`)
    if (Math.abs(l.cx - ideal(i)) > 1) out.push(`label ${l.text} is centred ${l.cx.toFixed(1)}, its ${k.mode === 'points' ? 'point' : 'band'} is at ${ideal(i).toFixed(1)}`)
    if (Math.abs(l.size - 12) > 0.3) out.push(`label ${l.text} is ${l.size.toFixed(1)} px, not 12`)
  })
  out.push(...p.cuts.map((c) => `cut: ${c}`))
  if (k.mode === 'points') {
    if (!p.curve) out.push('no curve found')
    else {
      if (Math.abs(p.curve.l - x0) > 1) out.push(`curve starts at ${p.curve.l.toFixed(1)}, the plot's left is ${x0.toFixed(1)}`)
      if (Math.abs(p.curve.r - (x0 + w)) > 1) out.push(`curve ends at ${p.curve.r.toFixed(1)}, the plot's right is ${(x0 + w).toFixed(1)}`)
    }
  } else if (p.bars) {
    const band = w / n
    if (p.bars.l < x0 - 1 || p.bars.l > x0 + band * 0.25) out.push(`the first bar starts at ${p.bars.l.toFixed(1)}, the plot's left is ${x0.toFixed(1)}`)
    if (p.bars.r > x0 + w + 1 || p.bars.r < x0 + w - band * 0.25) out.push(`the last bar ends at ${p.bars.r.toFixed(1)}, the plot's right is ${(x0 + w).toFixed(1)}`)
  }
  if (k.grid) {
    if (!p.grid) out.push('no grid')
    else {
      if (Math.abs(p.grid.l - x0) > 1) out.push(`grid starts at ${p.grid.l.toFixed(1)}, the plot's left is ${x0.toFixed(1)}`)
      if (Math.abs(p.grid.r - (x0 + w)) > 1) out.push(`grid ends at ${p.grid.r.toFixed(1)}, the plot's right is ${(x0 + w).toFixed(1)}`)
    }
  }
  return out
}
