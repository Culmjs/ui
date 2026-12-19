import type { Decl, Node, SceneMark } from '@culmjs/core'
import { c } from '../palette.ts'
import { pieOuter, pieSpans, radar, radial, radialBars, sector, donut, type Prim } from './chart-geometry.ts'
import { easeInv, easeSteps, PLAN2, play } from './chart-motion.ts'
import { inkColour, px, shape, short120, pct } from './chart-parts.ts'

// Pie, radar and radial charts: `aspect-square max-h-[250px]` as in shadcn, so a card under 300 px shrinks the chart with it (round 3, I7); everything inside is sized in percent of that box, the geometry drawn in a 250 viewBox.
// Drawn in, with no script and no cover: a ring is grown sector by sector, each sector a wedge from east to its own end that turns into view inside a half-disc clip (and, over half a turn, a second piece in the lower clip that starts when the first is full), painted from the last sector to the first, so that at progress p sector k lies between p x its start and p x its end: recharts' picture. A radar polygon scales in from its centre. Each follows CSS `ease` (chart-motion.ts). The exact ring fades in at 1.5 s as the wedges go out (a pile of wedges leaves a fringe at rest). With reduced motion no animation runs and the base styles show the finished chart.

const fill = { position: 'absolute' as const, inset: { left: px(0), top: px(0), right: px(0), bottom: px(0) } }
const full = { width: 'fill' as const, height: 'fill' as const }
const MS = 1500

/** The square the chart is drawn in: at most 250 px, the card's width under that. */
export const square = (id: string, name: string, children: Node[]): Node => ({ id, kind: 'box', name, slot: { align: 'center' }, style: { base: { width: 'fill', maxWidth: px(250), aspect: 1, position: 'relative' } }, children })
const still = (id: string, prims: Prim[], label: string, extra: Decl = {}): Node => shape(id, [250, 250], prims, label, { ...full, ...fill, ...extra }) // the layers of a round chart lie over each other

/** One wedge from east to `e` degrees in the ring r0 to r1, grown by two turning half-rings. */
function wedge(id: string, r0: number, r1: number, e: number, colour: { series: number }): Node[] {
  const upper = sector(125, 125, r0, r1, 0, 180)
  const lower = sector(125, 125, r0, r1, 180, 359.999)
  const at = e > 180 ? [easeInv(180 / e)] : []
  const piece = (key: string, d: string, top: number, turn: (theta: number) => number): Node => ({
    id: `${id}${key}c`,
    kind: 'box',
    name: 'Wedge clip',
    slot: {},
    style: { base: { position: 'absolute', inset: { left: px(0), right: px(0), top: pct(top === 0 ? 0 : 50), bottom: pct(top === 0 ? 50 : 0) }, overflow: 'clip' } }, // half the box: percent insets (a percent height is at most 100)
    children: [{
      id: `${id}${key}t`,
      kind: 'box',
      name: 'Wedge piece',
      slot: {},
      style: { base: { position: 'absolute', inset: { left: px(0), right: px(0), top: pct(top), bottom: pct(top === 0 ? -100 : 0) } } }, // twice the clip's height: the whole chart box, whose centre it turns about
      motion: play(easeSteps((p) => ({ rotateDeg: turn(p * e) }), MS, { at, plan: PLAN2 })),
      children: [{ id: `${id}${key}s`, kind: 'shape', name: 'Wedge', slot: {}, props: { geometry: { type: 'path', d, view: [250, 250] }, fill: inkColour(colour) }, style: { base: full } }],
    }],
  })
  // the upper piece is the half-ring turned so that its far end lies at theta (hidden below east at 0); the lower one likewise from half a turn on
  return [piece('u', upper, 0, (th) => 180 - Math.min(th, 180)), ...(e > 180 ? [piece('l', lower, -100, (th) => 360 - Math.max(th, 180))] : [])]
}

/** The grown wedges and the exact finished shapes: `ring` (the finished fills, a shape) fades in as the wedges go out. */
function sweep(wedges: Node[], ring: Node): Node[] {
  // from `a` (held while the rings grow, by the first frame filling backwards) to `b` in 1 ms at the end
  const hold = (a: number, b: number) => [{ target: 'self' as const, from: { opacity: a }, to: { opacity: a }, durationMs: MS, ease: 'linear' as const }, { target: 'self' as const, from: { opacity: a }, to: { opacity: b }, durationMs: 1, ease: 'linear' as const }]
  return [
    { ...ring, motion: play(hold(0, 1)) },
    { id: 'wedges', kind: 'box', name: 'Growing sectors', slot: {}, style: { base: { ...fill, opacity: 0 } }, motion: play(hold(1, 0)), children: wedges },
  ]
}

export type RingText = SceneMark[]
/** A pie or donut: `inner` 60 for the donut, 0 for a pie. `names` are for the accessible name. */
export function pie(values: number[], names: string[], o: { inner: number; text?: RingText; title: string }): Node {
  const spans = pieSpans(values)
  const outer = pieOuter(250)
  const wedges = spans.flatMap((s, k) => [{ k, s }]).reverse().flatMap(({ k, s }) => wedge(`w${k}`, o.inner, outer, s.e, { series: k }))
  const ring = still('ring', donut(250, values, o.inner), short120(`${o.title}: ${values.map((v, i) => `${names[i] ?? i + 1} ${v}`).join(', ')}`))
  const text = o.text ? [{ ...still('text', [], ''), props: { geometry: { type: 'scene', view: [250, 250] }, marks: o.text } } as Node] : []
  return square('plot', 'Pie chart', [...sweep(wedges, ring), ...text])
}

/** Radial bars: each bar its own wedge, from east to its own end, over the full tracks. */
export function radialChart(values: number[], names: string[], o: { title: string }): Node {
  const bars = radialBars(values)
  const wedges = bars.flatMap((b, k) => wedge(`w${k}`, b.r0, b.r1, b.e, { series: k }))
  const all = radial(250, values)
  const tracks = still('tracks', all.slice(0, values.length), '')
  const ring = still('ring', all.slice(values.length), short120(`${o.title}: ${values.map((v, i) => `${names[i] ?? i + 1} ${v}`).join(', ')}`))
  return square('plot', 'Radial chart', [tracks, ...sweep(wedges, ring)])
}

/** A radar: the grid and labels stay, the polygon scales in from the centre. */
export function radarChart(labels: string[], values: number[], o: { title: string }): Node {
  const prims = radar(250, { labels, values })
  const poly = prims.filter((p) => p.t === 'path' && p.fill)
  const rest = prims.filter((p) => !(p.t === 'path' && p.fill))
  const grown = { ...still('poly', poly, short120(`${o.title}: ${labels.map((l, i) => `${l} ${values[i]}`).join(', ')}`)), motion: play(easeSteps((p) => ({ scale: p }), MS, { plan: PLAN2 })) }
  return square('plot', 'Radar chart', [still('grid', rest, ''), grown])
}

export const centreText = (total: string, caption: string): SceneMark[] => [
  { label: total, at: [125, 125 + 0.26 * 30], anchor: 'middle', size: 30, weight: 700, fill: c('foreground') },
  { label: caption, at: [125, 149 + 0.26 * 12], anchor: 'middle', size: 12, fill: c('muted-foreground') },
]
