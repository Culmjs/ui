import { n3, niceStep } from './chart-geometry.ts'
import { sector } from './chart-geometry.ts'

// RadialBarChart variants (round 6, group (c)): the geometry of recharts' radial bars with a start and an end angle, a corner radius, stacked bars and the rings of a PolarGrid, checked against the live capture in __tests__/chart-radial.spec.ts. Kept apart from chart-geometry.ts and chart-polar.ts so that the other lane's merge stays small.
// Angles are degrees counter-clockwise from east (recharts' own), a bar's sweep is value / largest x (end - start), at most 359.999.

const rad = (deg: number) => (deg * Math.PI) / 180
const pt = (c: number, r: number, deg: number): [number, number] => [c + r * Math.cos(rad(deg)), c - r * Math.sin(rad(deg))]
const q = (p: [number, number]) => `${n3(p[0])},${n3(p[1])}`
export const FULL = 359.999

/** A ring sector with rounded corners as recharts' `getSectorPath` with `cornerRadius` prints it: each corner is an arc of radius `cr` tangent to the arc and to the radial edge (`cr` is at most half the ring's width). `cr` 0 is the plain sector. */
export function roundSector(c: number, r0: number, r1: number, a0: number, a1: number, cr: number): string {
  const k = Math.min(cr, (r1 - r0) / 2)
  if (k <= 0) return sector(c, c, r0, r1, a0, a1)
  const ro = r1 - k // the centres of the outer corner circles lie at ro from the middle, of the inner ones at ri
  const ri = r0 + k
  const da = (rho: number) => (Math.asin(k / rho) * 180) / Math.PI
  const edge = (rho: number, a: number) => pt(c, Math.sqrt(rho * rho - k * k), a) // where a corner circle touches the radial edge
  const big = a1 - a0 > 180 ? 1 : 0
  const corner = `A${k},${k},0,0,0,`
  return `M${q(edge(ro, a0))}${corner}${q(pt(c, r1, a0 + da(ro)))}A${r1},${r1},0,${big},0,${q(pt(c, r1, a1 - da(ro)))}${corner}${q(edge(ro, a1))}L${q(edge(ri, a1))}${corner}${q(pt(c, r0, a1 - da(ri)))}A${r0},${r0},0,${big},1,${q(pt(c, r0, a0 + da(ri)))}${corner}${q(edge(ri, a0))}Z`
}

export type RadialOpts = {
  inner: number
  outer: number
  start?: number
  end?: number
  /** the bars' corner radius (`cornerRadius`) */
  cr?: number
  /** the grey track of each bar (`background`), over the whole sweep */
  track?: boolean
  /** stacked: the whole sweep is the sum (an author's data: each value its true share). shadcn's demo takes the largest value and cuts the rest off. */
  sum?: boolean
}

/** The ring of each bar (one category a bar, as in `radial`: a band of (outer - inner) / n with 10% either side) and the angles it covers. `stack`: the values are one category's, stacked from `start`, sharing the one ring; the domain is the largest value and the stack ends at `end`. */
export function radialLayout(values: number[], o: RadialOpts, stack = false): { r0: number; r1: number; a0: number; a1: number }[] {
  const start = o.start ?? 0
  const span = (o.end ?? 360) - start
  const n = stack ? 1 : values.length
  const band = (o.outer - o.inner) / n
  const gap = band * 0.1
  const width = Math.floor(band - 2 * gap)
  if (stack) {
    // the demo's domain is the largest value, not the sum (read live: 570 and 1260 over 180 degrees put the first bar at 81.4 degrees, and the second runs out of the chart at 180)
    const whole = o.sum ? values.reduce((a, v) => a + v, 0) : Math.max(...values)
    const top = whole > 0 ? whole : 1
    const end = start + span
    let a = start
    return values.map((v) => { const a0 = a; a = Math.min(end, a + (v / top) * span); return { r0: o.inner + gap, r1: o.inner + gap + width, a0, a1: Math.min(a, a0 + FULL) } })
  }
  const max = Math.max(...values) > 0 ? Math.max(...values) : 1
  return values.map((v, i) => ({ r0: o.inner + band * i + gap, r1: o.inner + band * i + gap + width, a0: start, a1: start + Math.min(FULL, (v / max) * span) }))
}

/** The circles and spokes of `PolarGrid gridType="circle"` for a radial chart: a circle at the middle of each band, and a spoke from the inner to the outer radius at each tick of the angle axis (ticks `step` apart up to the largest value, over the full circle). */
export function radialGrid(values: number[], o: RadialOpts): { circles: number[]; spokes: [number, number, number, number][] } {
  const n = values.length
  const band = (o.outer - o.inner) / n
  const max = Math.max(...values) > 0 ? Math.max(...values) : 1
  const step = tickStep(max, 15)
  const spokes: [number, number, number, number][] = []
  for (let v = 0; v <= max; v += step) {
    const a = (v / max) * ((o.end ?? 360) - (o.start ?? 0)) + (o.start ?? 0)
    const [x0, y0] = pt(125, o.inner, a)
    const [x1, y1] = pt(125, o.outer, a)
    spokes.push([n3(x0), n3(y0), n3(x1), n3(y1)])
  }
  return { circles: values.map((_, i) => o.inner + band * (i + 0.5)), spokes }
}

/** recharts' nice step for `count` ticks over 0 to `max`. */
export const tickStep = (max: number, count: number): number => niceStep(max / (count - 1))

// ---- the nodes ----
import type { Decl, Node, SceneMark } from '@culmjs/core'
import { c } from '../palette.ts'
import { describeParts, px } from './chart-parts.ts'
import type { Prim } from './chart-geometry.ts'
import { play } from './chart-motion.ts'
import { square, still, sweep, wedge } from './chart-polar.ts'

export type RadialVariant = RadialOpts & {
  /** the values are one category's, stacked (radial-stacked) */
  stack?: boolean
  /** which palette colour each bar takes (default: the bar's own number) */
  colours?: number[]
  /** the circles and spokes of `PolarGrid gridType="circle"` (radial-grid) */
  grid?: boolean
  /** the two discs of a `PolarGrid` with `polarRadius` (outer: muted, inner: the card's own colour) */
  discs?: [number, number]
  /** the label at each bar's start, along the arc (radial-label) */
  arcLabels?: boolean
  /** the text in the middle: the number (36 px or 24 px, bold) over the caption (12 px). `middle`: dominant-baseline middle at y 125 and 149 (text-4xl), else the baselines at 109 and 129 (text-2xl) */
  centre?: { caption: string; sum?: boolean; middle: boolean }
}

// shortcut: Arial's widths stand in for the page's font (a svg `textPath` lays the word out in recharts); upgrade when core has a text-on-path mark (core ask). Trial with the browser's own per-letter widths (system-ui at 11 px, measured in the reference page): the exact pin moved from 1,776 to 1,798, so the table is not what is left; see exact-chart-radial-label.spec.ts.
/** Arial's advance widths (1000 to the em) for the letters of the labels: the glyphs of a word placed along an arc need each one's width, and a svg `textPath` that lays them out is not a mark core has. The page's own font is a few percent off these. */
const ADV: Record<string, number> = { a: 556, b: 556, c: 500, d: 556, e: 556, f: 278, g: 556, h: 556, i: 222, j: 222, k: 500, l: 222, m: 833, n: 556, o: 556, p: 556, q: 556, r: 333, s: 500, t: 278, u: 556, v: 500, w: 722, x: 500, y: 500, z: 500, C: 722, S: 667, F: 611, E: 667, O: 778 }

/** A word along the arc of radius `r` from `a0` degrees (counter-clockwise from east) forward, each letter a mark turned to the arc; the baseline of a letter is 0.35 em under the arc (`dominant-baseline: central`). */
function arcWord(word: string, r: number, a0: number, offset: number, size: number): SceneMark[] {
  let s = 0 // `offset` is DEGREES along the arc (recharts' textPath startOffset is 5 degrees at every radius; review I3: 5 px was the fault)
  a0 += offset
  return [...word].map((ch) => {
    const w = ((ADV[ch] ?? 556) * size) / 1000
    const a = a0 + ((s + w / 2) / r) * (180 / Math.PI)
    s += w
    const [x, y] = pt(125, r, a)
    return { label: ch, at: [n3(x), n3(y + 0.35 * size)] as [number, number], anchor: 'middle' as const, size, fill: '#ffffff', rotate: [n3(-(a + 90)), n3(x), n3(y)] as [number, number, number] }
  })
}

const SIZE = 250
const MS = 1500
const hold = (a: number, b: number) => [{ target: 'self' as const, from: { opacity: a }, to: { opacity: a }, durationMs: MS, ease: 'linear' as const }, { target: 'self' as const, from: { opacity: a }, to: { opacity: b }, durationMs: 1, ease: 'linear' as const }]
const fillBox = { position: 'absolute' as const, inset: { left: px(0), top: px(0), right: px(0), bottom: px(0) } }

/** A radial chart of the demos with their own angles, corners, grids, labels and middle text; the bars grow in as wedges (from their own start angle) and the exact bars (rounded) take over at the end. */
export function radialVariant(values: number[][], labels: string[], names: string[], o: RadialVariant & { title: string }): Node {
  const v = o.stack ? values.map((s) => s[0]) : values[0]
  const bars = radialLayout(v, o, o.stack)
  const colour = (k: number) => ({ series: o.colours?.[k] ?? k })
  const start = o.start ?? 0
  const end = o.end ?? 360
  const layers: Node[] = []
  const nodeWith = (id: string, marks: SceneMark[]): Node => ({ ...still(id, [], ''), props: { geometry: { type: 'scene', view: [SIZE, SIZE] }, marks } } as Node)
  if (o.discs) layers.push(nodeWith('discs', [{ circle: [125, 125, o.discs[0]], fill: c('muted') }, { circle: [125, 125, o.discs[1]], fill: c('background') }]))
  if (o.grid) {
    const g = radialGrid(v, o)
    const prims: Prim[] = [...g.circles.map((r): Prim => ({ t: 'path', d: `M${n3(125 - r)},125A${r},${r},0,1,0,${n3(125 + r)},125A${r},${r},0,1,0,${n3(125 - r)},125Z`, stroke: 'border', sw: 1 })), ...g.spokes.map(([x1, y1, x2, y2]): Prim => ({ t: 'line', x1, y1, x2, y2, ink: 'border' }))]
    layers.push(still('grid', prims, ''))
  }
  if (o.track) layers.push(still('tracks', bars.map((b): Prim => ({ t: 'path', d: roundSector(125, b.r0, b.r1, start, Math.min(end, start + FULL), o.cr ?? 0), fill: 'track' })), ''))
  const desc = describeParts(o.title, v.length, o.stack ? 'stacked values' : 'bars')
  const ring = still('ring', bars.map((b, k): Prim => ({ t: 'path', d: roundSector(125, b.r0, b.r1, b.a0, b.a1, o.cr ?? 0), fill: colour(k) })), desc)
  // each bar grows as a wedge from east to its own sweep, turned to its start angle by a box
  const wedges = bars.flatMap((b, k) => {
    const piece = wedge(`w${k}`, b.r0, b.r1, b.a1 - b.a0, colour(k))
    return b.a0 === 0 ? piece : [{ id: `wr${k}`, kind: 'box', name: 'Turned wedge', slot: {}, style: { base: { ...fillBox, rotate: n3(-b.a0) } as Decl }, children: piece } as Node]
  })
  layers.push(...sweep(wedges, ring))
  if (o.arcLabels) {
    // a shape holds 64 marks: the words are cut to what each bar's share of them allows
    const keep = Math.max(1, Math.floor(60 / bars.length))
    const marks = bars.flatMap((b, k) => arcWord((labels[k][0].toUpperCase() + labels[k].slice(1)).slice(0, keep), (b.r0 + b.r1) / 2, b.a0, 5, 11))
    layers.push({ ...nodeWith('arcs', marks), style: { base: { ...fillBox, width: 'fill', height: 'fill' } }, motion: play(hold(0, 1) as never) } as Node) // the labels come with the finished bars (read live: none while they grow). Shown in the base style: the motion holds them at 0 until then, and with reduced motion (no motion at all) they stand there from the first frame (review I2)
  }
  if (o.centre) {
    const total = (o.stack ? v.reduce((a, b) => a + b, 0) : v[0]).toLocaleString('en-US')
    const big = o.centre.middle ? 36 : 24
    const marks: SceneMark[] = o.centre.middle
      ? [{ label: total, at: [125, 125 + 0.26 * 36], anchor: 'middle', size: 36, weight: 700, fill: c('foreground') }, { label: o.centre.caption, at: [125, 149 + 0.26 * 12], anchor: 'middle', size: 12, fill: c('muted-foreground') }]
      : [{ label: total, at: [125, 109], anchor: 'middle', size: big, weight: 700, fill: c('foreground') }, { label: o.centre.caption, at: [125, 129], anchor: 'middle', size: 12, fill: c('muted-foreground') }]
    layers.push(nodeWith('text', marks))
  }
  return square('plot', 'Radial chart', layers)
}
