import type { Decl, Node, Run } from '@culmjs/core'
import { CHART, legend, pct, px, shape, short120, text } from './chart-parts.ts'
import { c } from '../palette.ts'
import { LUCIDE } from './icon-shape.ts'
import { n3, niceMax, numText, radar, type Prim } from './chart-geometry.ts'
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
  /** a fill opacity for each series (`radar-multiple`: the second polygon has recharts' own default, 1) */
  fillOpacities?: number[]
  /** the chart's margin in px (`margin` of RadarChart; the rim is 0.8 of half what is left): default 5 */
  margin?: number
  /** a radius axis (`PolarRadiusAxis angle={60}`): the numbers 0 to the nice maximum along the 60 degree spoke, each turned 30 degrees */
  radiusAxis?: boolean
  /** the axis labels as shadcn's custom tick draws them: `desktop/mobile` in 13 px over the name in 12 px */
  customLabels?: boolean
  /** no angle axis, so no labels (`radar-radius` draws none) */
  noLabels?: boolean
  /** the legend of `ChartLegendContent` under the chart; `icons` replaces each colour key (chartConfig `icon`) */
  legend?: { icons?: (keyof typeof LUCIDE)[] }
}

const SIZE = 250
const MS = 1500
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
export function radarParts(labels: string[], series: number[][], o: RadarOpts = {}): { grid: Prim[]; polys: Prim[]; labels: Prim[]; axis: { s: string; x: number; y: number }[]; custom: { x: number; y: number; anchor: 'start' | 'middle' | 'end'; a: string; b: string; name: string }[] } {
  const n = labels.length
  const R = ((SIZE - 2 * (o.margin ?? 5)) / 2) * 0.8 // 96 at the default margin of 5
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
  const polys: Prim[] = series.map((v, k) => ({ t: 'path', d: poly(v.map((x, i) => vertex(n, i, (R * x) / max))), ...(o.lines ? { stroke: { series: k }, sw: 2 } : { fill: { series: k }, fillOpacity: o.fillOpacities?.[k] ?? o.fillOpacity ?? 0.6 }) }))
  // the dots (r 4, no stroke, the first series' colour) lie over every polygon, as recharts' layer 600 does: one path of circles
  if (o.dots) polys.push({ t: 'path', d: series[0].map((x, i) => { const [cx, cy] = vertex(n, i, (R * x) / max); return `M${n3(cx - 4)},${n3(cy)}a4,4,0,1,0,8,0a4,4,0,1,0,-8,0Z` }).join(''), fill: { series: 0 } })
  const axis = o.radiusAxis ? [0, 1, 2, 3, 4].map((k) => { const a = (60 * Math.PI) / 180; return { s: numText((k * max) / 4), x: C + ((R * k) / 4) * Math.cos(a), y: C - ((R * k) / 4) * Math.sin(a) } }) : []
  // the custom tick: baseline at the point 8 px past the rim (the first one 10 px higher), the anchor by side
  const custom = o.customLabels ? labels.map((name, i) => { const [x, y] = vertex(n, i, R + 8); const cos = Math.cos(((90 - (i * 360) / n) * Math.PI) / 180); return { x, y: y + (i === 0 ? -10 : 0), anchor: (Math.abs(cos) < 1e-6 ? 'middle' : cos > 0 ? 'start' : 'end') as 'start' | 'middle' | 'end', a: String(series[0][i]), b: String(series[1]?.[i] ?? ''), name } }) : []
  return { grid, polys, labels: o.customLabels || o.noLabels ? [] : radar(SIZE, { labels, values: series[0] }).filter((p) => p.t === 'text'), axis, custom }
}

const layer = (id: string, prims: Prim[], label: string, extra: Decl = {}): Node => shape(id, [SIZE, SIZE], prims, label, { ...full, ...fill, ...extra })

const MUTED = c('muted-foreground')
/** The numbers of the custom tick. shadcn's are a svg `text` with no fill, so black in both schemes (nearly invisible on the dark card); the kit draws them in the foreground colour. The one-word switch to shadcn's own: `'#000000'`. */
const NUMBERS = c('foreground')
/** shadcn's custom tick as HTML (the numbers are the foreground colour: shadcn's own are a svg text with no fill, black on the dark card): the two lines of text flow in the page's font (a svg `text` needs the width of `186/80` to place its parts). The first baseline is `y`; the box is 16 px a line. */
function customLabel(l: { x: number; y: number; anchor: 'start' | 'middle' | 'end'; a: string; b: string; name: string }, i: number): Node[] {
  // from the top of a 16 px line to the baseline of a 13 px and of a 12 px run (measured against the capture)
  const place = (id: string, baseline: number, base: number, size: number, weight: number, runs: Run[]): Node => {
    const t = text(id, 'p', '', { position: 'absolute', inset: { left: pct((l.x / SIZE) * 100), top: pct(((baseline - base) / SIZE) * 100) }, move: { x: pct(l.anchor === 'middle' ? -50 : l.anchor === 'end' ? -100 : 0), y: px(0) }, nowrap: true, margin: 0, size, weight, lineHeight: 16 / size, textAlign: l.anchor === 'middle' ? 'center' : l.anchor === 'end' ? 'end' : 'start', color: NUMBERS })
    t.props = { level: 'p', runs }
    return t
  }
  return [place(`cl${i}`, l.y, 13, 13, 500, [{ text: l.a }, { text: '/', style: { color: MUTED } }, { text: l.b }]), place(`cl${i}n`, l.y + 16, 12, 12, 500, [{ text: l.name, style: { color: MUTED } }])]
}

/** The legend under the chart: `ChartLegendContent` at the chart's bottom edge less 10 px; with icons each key is the series' lucide icon (12 px, muted). */
function radarLegend(names: string[], icons?: (keyof typeof LUCIDE)[]): Node {
  const l = legend(names, CHART, { gap: 16, edge: -10, sides: 0 })
  if (!icons) return l
  const row = l.children![0]
  row.children = row.children!.map((item, i) => ({ ...item, children: [{ id: `lg${i}d`, kind: 'shape', name: 'Icon', slot: {}, props: { geometry: { type: 'path', d: LUCIDE[icons[i]].d, view: [24, 24] }, fill: MUTED, label: icons[i] }, style: { base: { width: px(12), height: px(12) } } } as Node, item.children![1]] }))
  return l
}

/** A radar chart: the grid and labels stay, the polygons and dots scale in from the centre. */
export function radarVariant(labels: string[], series: number[][], o: RadarOpts & { title: string; names?: string[] }): Node {
  const p = radarParts(labels, series, o)
  const grown = { ...layer('poly', p.polys, short120(`${o.title}: ${(o.names ?? []).slice(0, series.length).join(' and ')}, ${labels.length} axes. The numbers are in the data table after it.`)), motion: play(easeSteps((q) => ({ scale: q }), MS, { plan: PLAN2 })) }
  // the radius axis lies over the polygons (recharts' layer 500): its numbers, each turned 30 degrees about its own point
  const axis: Node[] = p.axis.length ? [{ ...layer('axis', [], ''), props: { geometry: { type: 'scene', view: [SIZE, SIZE] }, marks: p.axis.map((t) => ({ label: t.s, at: [n3(t.x), n3(t.y)], anchor: 'middle' as const, size: 12, fill: c('foreground'), rotate: [30, n3(t.x), n3(t.y)] as [number, number, number] })) } } as Node] : []
  return square('plot', 'Radar chart', [layer('grid', [...p.grid, ...p.labels], ''), grown, ...axis, ...(p.custom.length ? [{ id: 'cl', kind: 'box', name: 'Labels', slot: {}, style: { base: { ...fill, overflow: 'clip' } }, children: p.custom.flatMap(customLabel) } as Node] : []), ...(o.legend ? [radarLegend(o.names ?? labels, o.legend.icons)] : [])])
}
