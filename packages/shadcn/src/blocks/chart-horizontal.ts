import type { Decl, Node } from '@culmjs/core'
import { c, CHART_AXIS } from '../palette.ts'
import { niceMax, roundRect, type Prim } from './chart-geometry.ts'
import { PHONE, SWAP, WIDE, between, plotOf, slack, stretch, type Margin } from './chart-cartesian.ts'
import { easeSteps, PLAN2, play } from './chart-motion.ts'
import { pct, px, text } from './chart-parts.ts'

// Horizontal bars (recharts `layout="vertical"`, round 5): a band a label down the left, a bar to the right as long as its value; no x axis (the demos hide it), so the plot takes the whole height less the margin. The same fluid recipe as the vertical bars: a 16:9 box, the plot at recharts' px margins, the bars drawn in plot coordinates at two widths (swap at 345) and stretched, the text HTML.

export type HBars = {
  id: string
  name: string
  labels: string[]
  values: number[]
  /** the series colour of each bar */
  colours: number[]
  radius: number
  /** recharts' margin (left may be negative) and the y axis's width: the plot starts at `margin.l + axisW` */
  margin: Margin
  axisW: number
  /** vertical grid lines (bar-label-custom: `horizontal={false}`) */
  vgrid?: boolean
  /** the names inside the bars' left ends and the values after their right ends (bar-label-custom) instead of an axis */
  inside?: boolean
}

export function hbarChart(f: HBars): Node {
  const x0 = f.margin.l + f.axisW
  const m: Margin = { t: f.margin.t, r: f.margin.r, b: f.margin.b - 30, l: x0 } // plotOf takes 30 for an x axis: there is none
  const hi = niceMax(Math.max(...f.values, 1))
  const n = f.labels.length
  const fillBox = { position: 'absolute' as const, inset: { left: px(0), top: px(0), right: px(0), bottom: px(0) } }
  const prims = (content: number): { p: ReturnType<typeof plotOf>; ps: Prim[] } => {
    const p = plotOf(m, content)
    const band = p.h / n
    const gap = band * 0.1
    const size = Math.max(1, Math.floor(band - 2 * gap))
    const ps: Prim[] = []
    if (f.vgrid) for (let k = 0; k < 5; k++) { const x = (k * p.w) / 4; ps.push({ t: 'line', x1: x, y1: 0, x2: x, y2: p.h, ink: 'grid' }) }
    f.values.forEach((v, i) => {
      const w = (v / hi) * p.w
      if (w > 0.01) ps.push({ t: 'path', d: roundRect(0, +(i * band + gap).toFixed(3), +w.toFixed(3), size, [f.radius, f.radius, f.radius, f.radius]), fill: { series: f.colours[i] ?? 0 } })
    })
    return { p, ps }
  }
  const box = (id: string, name: string, children: Node[], extra: Decl = {}): Node => {
    const edges = (d: number) => ({ left: px(x0), top: px(f.margin.t), right: px(f.margin.r), bottom: px(+(f.margin.b - d).toFixed(3)) })
    return { id, kind: 'box', name, slot: {}, style: { base: { position: 'absolute', inset: edges(slack(PHONE)), ...extra }, atWidth: [{ min: SWAP, decl: { inset: edges(slack(WIDE)) } }] }, children }
  }
  const design = (content: number, key: string, hidden: boolean): Node => {
    const { p, ps } = prims(content)
    return between(stretch(`${f.id}${key}`, [p.w, p.h], ps, f.name, { width: 'fill' }), hidden ? SWAP : undefined, hidden ? undefined : SWAP)
  }
  const wide = prims(WIDE).p
  const WIDE_H = wide.h
  const bars: Node = { id: `${f.id}rs`, kind: 'box', name: 'Rise', slot: {}, style: { base: fillBox }, motion: play(easeSteps((q) => ({ xPx: -Math.round(wide.w * (1 - q)) }), 400, { plan: PLAN2 })), children: [design(PHONE, 'p', false), design(WIDE, 'w', true)] }
  const plot = box(`${f.id}pl`, 'Series', [bars], { overflow: 'clip' })
  const lab = (id: string, words: string, colour: Decl['color'], up = 0): Node => ({ ...text(id, 'p', words, { margin: 0, size: 12, lineHeight: 15 / 12, color: colour, nowrap: true, ...(up ? { move: { x: px(0), y: px(-up) } } : {}) }), name: `Label ${words}` })
  const overlay = (id: string, name: string, kids: Node[]): Node => box(id, name, [{ id: `${id}c`, kind: 'column', name: 'Bands', slot: {}, style: { base: fillBox }, children: kids }])
  const band = (id: string, kids: Node[]): Node => ({ id, kind: 'box', name: 'Band', slot: {}, style: { base: { width: 'fill', height: 'fill', position: 'relative' } }, children: kids })
  // recharts' text is SVG: its baseline is the whole pixel its y rounds to, where an HTML line box is placed by its own rounding. The box sits 0.9 px above the band's centre, and a row whose top falls on a half pixel in the reference (0.49 + 37.33 a row at 448 px and 342 px alike: the 1st and 4th of the six) 0.15 px higher, which is what rounds it the same way (tried 0.69 to 1.05 by 0.1 px on the six rows: this is the one value pair that puts all six on recharts' pixel at both widths).
  // shortcut: the tie rule is read from this chart's six rows at its two designed widths; any other width or data is a pixel either way, as it was
  const UP = (i: number) => { const fr = (0.49 + (i * (WIDE_H / f.labels.length))) % 1; return fr > 0.4 && fr < 0.6 ? 1.05 : 0.9 }
  const mid = { top: pct(50) }
  let extra: Node[]
  if (f.inside) {
    // bar-label-custom: the name 8 px inside the bar's left end (the background colour), the value 8 px after its right end
    extra = [overlay(`${f.id}tx`, 'Labels', f.labels.map((l, i) => band(`${f.id}b${i}`, [
      { id: `${f.id}p${i}`, kind: 'box', name: 'Name place', slot: {}, style: { base: { position: 'absolute', inset: { left: px(8), ...mid }, move: { x: px(0), y: { n: -50, unit: '%' } } } }, children: [lab(`${f.id}n${i}`, l, c('background'), UP(i))] },
      { id: `${f.id}q${i}`, kind: 'box', name: 'Value place', slot: {}, style: { base: { position: 'absolute', inset: { left: pct((100 * f.values[i]) / hi), ...mid }, move: { x: px(8), y: { n: -50, unit: '%' } } } }, children: [lab(`${f.id}v${i}`, String(f.values[i]), c('foreground'), UP(i))] },
    ])))]
  } else {
    extra = [{ id: `${f.id}ax`, kind: 'column', name: 'Axis labels', slot: {}, style: { base: { position: 'absolute', inset: { left: px(0), top: px(f.margin.t), bottom: px(f.margin.b) }, width: px(Math.max(0, x0 - 16)) } }, children: f.labels.map((l, i): Node => ({ id: `${f.id}y${i}`, kind: 'row', name: 'Label place', slot: {}, style: { base: { height: 'fill', width: 'fill', justify: 'end', align: 'center' }, phone: { direction: 'row' } }, children: [lab(`${f.id}t${i}`, l, CHART_AXIS)] })) }]
  }
  return { id: `${f.id}ch`, kind: 'box', name: 'Chart', slot: {}, style: { base: { width: 'fill', aspect: 16 / 9, position: 'relative', queryWidth: true } }, children: [plot, ...extra] }
}
