import type { Decl, Node } from '@culmjs/core'
import { px, shape, short120 } from './chart-parts.ts'
import { n3, niceMax, radar, type Prim } from './chart-geometry.ts'
import { PLAN2, easeSteps, play } from './chart-motion.ts'
import { square } from './chart-polar.ts'

// Radar charts (recharts' RadarChart as ui.shadcn.com draws it): the grid (polygons or circles, spokes or not, filled or not), one polygon a series (filled, or only a 2 px line), dots on the vertices, the axis labels. Round 6 of the charts lane; kept apart from chart-polar.ts so that the other lane's merge stays small.
// Motion (read live, `probe-live`): the polygon grows from the centre in 1.5 s of CSS `ease` and its dots are carried out with its vertices at their full 8 px. Here the dots are marks of the polygon's own shape, so they go out with it (one motion for the polygon and the dots: a second radar on a page costs 0.3 KB of css, where a motion of each dot was 1.8 KB, because core writes a rule and keyframes for every motion) but their radius grows with the scale, 4 px x the curve (gap `chart-stroke-stretch`, radar part: core has no non-scaling shape).

export type RadarOpts = {
  /** the concentric rings: polygons (default), circles or none */
  grid?: 'polygon' | 'circle' | 'none'
  /** the lines from the centre to each axis (default yes) */
  spokes?: boolean
  /** the rings' own fill: the first series' colour at 20% (`fill-(--color-desktop) opacity-20`), and the spokes at 20% */
  gridFill?: boolean
  /** radii of the rings in px of the 250 square, in place of the quarters of the radius (`polarRadius`) */
  radii?: number[]
  dots?: boolean
  /** the polygons are a 2 px line, no fill */
  lines?: boolean
  fillOpacity?: number
}

const SIZE = 250
const MS = 1500
const R = ((SIZE - 10) / 2) * 0.8 // 96
const C = SIZE / 2
const fill = { position: 'absolute' as const, inset: { left: px(0), top: px(0), right: px(0), bottom: px(0) } }
const full = { width: 'fill' as const, height: 'fill' as const }

const vertex = (n: number, i: number, r: number): [number, number] => {
  const a = ((90 - (i * 360) / n) * Math.PI) / 180
  return [C + r * Math.cos(a), C - r * Math.sin(a)]
}
const poly = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${n3(x)},${n3(y)}`).join('') + 'Z'
const circle = (r: number) => `M${n3(C - r)},${C}A${r},${r},0,1,0,${n3(C + r)},${C}A${r},${r},0,1,0,${n3(C - r)},${C}Z`

/** The geometry, in the 250 square: the grid, the polygon of each series, the vertices and the axis labels (as `radar()` draws them). */
export function radarParts(labels: string[], series: number[][], o: RadarOpts = {}): { grid: Prim[]; polys: Prim[]; labels: Prim[] } {
  const n = labels.length
  const max = niceMax(Math.max(...series.flat()))
  const ring = (r: number) => (o.grid === 'circle' ? circle(r) : poly(labels.map((_, i) => vertex(n, i, r))))
  const radii = o.radii ?? [1, 2, 3, 4].map((k) => (R * k) / 4)
  const grid: Prim[] = []
  if (o.grid !== 'none') for (const r of radii) grid.push({ t: 'path', d: ring(r), stroke: 'border', sw: 1, ...(o.gridFill ? { fill: { series: 0 }, fillOpacity: 0.2 } : {}) })
  if (o.grid !== 'none' && o.spokes !== false) {
    for (let i = 0; i < n; i++) {
      const [x, y] = vertex(n, i, R)
      grid.push(o.gridFill ? { t: 'path', d: `M${C},${C}L${n3(x)},${n3(y)}`, stroke: 'border', sw: 1, fillOpacity: 0.2 } : { t: 'line', x1: C, y1: C, x2: n3(x), y2: n3(y), ink: 'border' })
    }
  }
  const polys: Prim[] = series.map((v, k) => ({ t: 'path', d: poly(v.map((x, i) => vertex(n, i, (R * x) / max))), ...(o.lines ? { stroke: { series: k }, sw: 2 } : { fill: { series: k }, fillOpacity: o.fillOpacity ?? 0.6 }) }))
  // the dots (r 4, no stroke, the first series' colour) lie over every polygon, as recharts' layer 600 does: one path of circles
  if (o.dots) polys.push({ t: 'path', d: series[0].map((x, i) => { const [cx, cy] = vertex(n, i, (R * x) / max); return `M${n3(cx - 4)},${n3(cy)}a4,4,0,1,0,8,0a4,4,0,1,0,-8,0Z` }).join(''), fill: { series: 0 } })
  return { grid, polys, labels: radar(SIZE, { labels, values: series[0] }).filter((p) => p.t === 'text') }
}

const layer = (id: string, prims: Prim[], label: string, extra: Decl = {}): Node => shape(id, [SIZE, SIZE], prims, label, { ...full, ...fill, ...extra })

/** A radar chart: the grid and labels stay, the polygons and dots scale in from the centre. */
export function radarVariant(labels: string[], series: number[][], o: RadarOpts & { title: string }): Node {
  const p = radarParts(labels, series, o)
  const grown = { ...layer('poly', p.polys, short120(`${o.title}: ${labels.map((l, i) => `${l} ${series.map((s) => s[i]).join('/')}`).join(', ')}`)), motion: play(easeSteps((q) => ({ scale: q }), MS, { plan: PLAN2 })) }
  return square('plot', 'Radar chart', [layer('grid', [...p.grid, ...p.labels], ''), grown])
}
