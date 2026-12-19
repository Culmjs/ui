import type { Decl, Node } from '@culmjs/core'
import { c, CHART_AXIS } from '../palette.ts'
import { grid, thinStep, type Cartesian, type Prim } from './chart-geometry.ts'
import { easeSteps, PLAN2, play } from './chart-motion.ts'
import { CHART, pct, px, shape } from './chart-parts.ts'

// A cartesian chart (area, line, bar) at any card width, as recharts lays it out (round 2, kept in round 3): a 16:9 box the card's width; the plot inside it at recharts' px margins, filling the rest; the series and the grid as shapes that stretch to the plot (`fit: stretch`), their geometry drawn in the plot's own coordinates at a content width recharts is exact at; the axis labels 12 px HTML text at percent positions of the plot; the dots 8 px discs at percent positions.

/** The content widths (card less 50 px) the geometry is drawn at. recharts is exact at 398 and 292 (the two it was read at). */
export const WIDE = 398
export const PHONE = 292
/** A curve is drawn again at four widths: a stretched stroke is as thick as the stretch makes it, so each drawing keeps the line within about 20% of 2 px over the widths it is shown at (round 3, I2). Cuts at 345, 480 and 680 px of content. */
export const STROKE_DESIGNS = [292, 398, 570, 780]
export const STROKE_CUTS = [345, 480, 680]
/** Where the plot box moves from the phone's rounding slack to the wide's, and where the bars change design. */
export const SWAP = Math.round((WIDE + PHONE) / 2)
/** The content width from which the grid has 5 lines (the plot is 150 px high). */
export const grid5Of = (m: { t: number; b: number }): number => Math.ceil(((180 + m.t + m.b) * 16) / 9)

export type Margin = Cartesian['margin']
export type Cart = {
  id: string
  margin: Margin
  mode: 'points' | 'bands'
  labels: string[]
  /** recharts' `tickMargin` of the x axis: 8 on an area and a line, 10 on bars */
  tickMargin: number
  name: string
  how: 'reveal' | 'rise'
  /** a filled series (an area), drawn at the wide design */
  fill?: (w: number, h: number) => Prim[]
  /** the curves, drawn at each of the four widths */
  strokes?: (w: number, h: number) => Prim[]
  /** bars: drawn at the two designs (their 4 px gap and corners are px) */
  bars?: (w: number, h: number) => Prim[]
  /** the content width from which the grid has 5 lines (a plot 150 px high); none: no grid */
  grid5?: number
  dotsOf?: (w: number, h: number) => Prim[]
  /** a label over each point or bar (LabelList position top, offset 12): `x` and `y` are fractions of the plot's width and of its height from the top */
  valueLabels?: { x: number; y: number; text: string }[]
  /** the hover columns, in the plot's box */
  over?: Node[]
  /** the tooltip panels, children of the chart box, drawn under the hover columns (the pointer then always reaches a column: a panel takes none) */
  floating?: Node[]
  /** no x axis (no labels, and the plot takes the axis's 30 px: the row's margin.b is -30) */
  noLabels?: boolean
  /** the legend row (HTML at the chart's bottom; the plot's bottom margin leaves room for it) */
  legend?: Node
  /** the state the chart box holds (which tooltip is open) */
  state?: Node['state']
}

/** recharts draws into an svg of the container's height rounded (223.875 is 224): the plot is that less the margins and the axis. */
const plotOf = (m: Margin, content: number) => ({ w: content - m.l - m.r, h: Math.round((content * 9) / 16) - m.t - m.b - 30 })
/** How far the rounded svg height is from the box's at a design width: the plot box and the labels move by it, so the plot is exactly the design's there. */
const slack = (content: number) => Math.round((content * 9) / 16) - (content * 9) / 16
const flat = (draw: (c: Cartesian) => Prim[], w: number, h: number): Prim[] => draw({ w, h: h + 30, margin: { t: 0, r: 0, b: 0, l: 0 } })
const edges = (m: Margin, d = 0) => ({ left: px(m.l), top: px(m.t), right: px(m.r), bottom: px(+(30 + m.b - d).toFixed(3)) })

const stretch = (id: string, view: [number, number], prims: Prim[], label: string, extra: Decl = {}): Node => {
  const s = shape(id, view, prims, label, { height: 'fill', position: 'absolute', inset: { left: px(0), top: px(0), right: px(0), bottom: px(0) }, ...extra }) // absolute: the shapes of a plot lie over each other
  return { ...s, props: { ...s.props!, fit: 'stretch' } }
}

/** Show a node between `from` (inclusive) and `to` (exclusive) px of content: hidden otherwise. A node has up to 4 width layers. */
const between = (n: Node, from: number | undefined, to: number | undefined): Node => {
  const atWidth = [...(from !== undefined ? [{ min: from, decl: { hidden: false } }] : []), ...(to !== undefined ? [{ min: to, decl: { hidden: true } }] : [])]
  return { ...n, style: { ...n.style, base: { ...(n.style!.base as Decl), ...(from !== undefined ? { hidden: true } : {}) }, ...(atWidth.length ? { atWidth } : {}) } }
}

/** The label row's text box starts under the axis line by the tick margin plus 2.52 px (recharts' text is tickMargin + 6 under it with a 0.71 em baseline shift; the HTML line box carries 12 px of ascent: read on the references, the rows of ink are the same). */
const labelTop = (tickMargin: number) => tickMargin + 2.52
/** A box that places a child (its left, top and offset are the only css that differs between the labels, the dots, the value labels of a chart): the children share one rule. */
const placed = (id: string, at: { inset: Decl['inset']; move: Decl['move'] }, child: Node): Node => ({ id, kind: 'box', name: 'Place', slot: {}, style: { base: { position: 'absolute', ...at } }, children: [child] })

export function cartesian(f: Cart): Node {
  const SW = SWAP
  const plotBox = (id: string, name: string, children: Node[], extra: Decl = {}): Node => ({ id, kind: 'box', name, slot: {}, style: { base: { position: 'absolute', inset: edges(f.margin, slack(PHONE)), ...extra }, atWidth: [{ min: SW, decl: { inset: edges(f.margin, slack(WIDE)) } }] }, children })
  const fillBox = { position: 'absolute' as const, inset: { left: px(0), top: px(0), right: px(0), bottom: px(0) } }
  // a line's dots are round whatever the width: boxes in the hover columns (x is the column's middle: one class for all; only the height is a class of its own), and where the chart has no hover columns they are circles of the stretched drawing (an ellipse a little off a circle away from the design's width: up to 16% at 340 px)
  const dp0 = plotOf(f.margin, WIDE)
  const circles = f.dotsOf ? f.dotsOf(dp0.w, dp0.h).filter((q): q is Extract<Prim, { t: 'circle' }> => q.t === 'circle') : []
  const colRow = f.over?.[0]
  const dotsInSvg = !!f.dotsOf && !(colRow?.children && colRow.children.length === circles.length && circles.length > 0)
  const overNodes: Node[] | undefined = f.over && f.dotsOf && !dotsInSvg && colRow?.children
    ? [{ ...colRow, children: colRow.children.map((col, i): Node => { const d = circles[i]; const R = d.r + d.sw / 2; return { ...col, children: [{ id: `${f.id}d${i}`, kind: 'box', name: 'Dot place', slot: {}, style: { base: { position: 'absolute', inset: { left: pct(50), top: pct((100 * d.cy) / dp0.h) } } }, children: [{ id: `${f.id}e${i}`, kind: 'box', name: 'Dot', slot: {}, style: { base: { move: { x: px(-R), y: px(-R) }, width: px(2 * R), height: px(2 * R), radius: R, border: { width: R, color: CHART[d.fill && typeof d.fill === 'object' ? d.fill.series % CHART.length : 0] } } } }] }, ...(col.children ?? [])] } }) }, ...f.over.slice(1)]
    : f.over

  // the grid: 4 lines on a plot under 150 px, 5 above; an svg that does not clip the half of a line that straddles the plot's edge
  const gridOf = (content: number, key: string, show5: boolean): Node => {
    const p = plotOf(f.margin, content)
    // with no top margin (an area, a line) recharts' svg clips the top line to its lower half: that half is a 1 px row at a quarter of the border's strength, not a line that would be drawn whole above the plot
    const lines = flat(grid, p.w, p.h).filter((l) => !(f.margin.t === 0 && l.t === 'line' && l.y1 < 0.5))
    const g = stretch(`${f.id}g${key}`, [p.w, p.h], lines, '', { width: 'fill', overflow: 'visible' })
    return between(g, show5 ? f.grid5 : undefined, show5 ? undefined : f.grid5)
  }
  const topHalf: Node[] = f.margin.t === 0 ? [{ id: `${f.id}gt`, kind: 'box', name: 'Top grid line', slot: {}, style: { base: { position: 'absolute', inset: { left: px(0), top: px(0), right: px(0) }, height: px(1), bg: { style: 'shadcn-border', alpha: 0.25 } } } }] : []
  const grids: Node[] = f.grid5 ? [gridOf(PHONE, '4', false), gridOf(WIDE, '5', true), ...topHalf] : []

  const series: Node[] = []
  if (f.fill) {
    const p = plotOf(f.margin, WIDE)
    series.push(stretch(`${f.id}f`, [p.w, p.h], f.fill(p.w, p.h), f.name, { width: 'fill' }))
  }
  if (f.strokes) {
    STROKE_DESIGNS.forEach((content, i) => {
      const p = plotOf(f.margin, content)
      const s = stretch(`${f.id}k${i}`, [p.w, p.h], [...f.strokes!(p.w, p.h), ...(dotsInSvg ? f.dotsOf!(p.w, p.h).filter((q) => q.t === 'circle') : [])], f.fill ? '' : f.name, { width: 'fill', ...(f.dotsOf ? { overflow: 'visible' as const } : {}) })
      series.push(between(s, i === 0 ? undefined : STROKE_CUTS[i - 1], i === STROKE_DESIGNS.length - 1 ? undefined : STROKE_CUTS[i]))
    })
  }
  if (f.bars) {
    const mk = (content: number, key: string, hidden: boolean): Node => {
      const p = plotOf(f.margin, content)
      const s = stretch(`${f.id}${key}b`, [p.w, p.h], f.bars!(p.w, p.h), f.name, { width: 'fill' })
      return between(s, hidden ? SW : undefined, hidden ? undefined : SW)
    }
    // the bars rise from under the axis, the two designs together (one box, one motion, one set of keyframes): from the wide design's plot height down, in the plot's clip, over 0.4 s on CSS `ease`
    series.push({ id: `${f.id}rs`, kind: 'box', name: 'Rise', slot: {}, style: { base: fillBox }, motion: play(easeSteps((q) => ({ yPx: Math.round(plotOf(f.margin, WIDE).h * (1 - q)) }), 400, { plan: PLAN2 })), children: [mk(PHONE, 'p', false), mk(WIDE, 'w', true)] })
  }

  // drawn in: an area and a line are revealed by a clip that moves in from the left while its content moves out of it (the chart stands still, nothing covers it); bars rise inside a clip at the plot's edge
  // a line's dots hang over the plot's edge (a dot is 8 px and its first and last are on the edge): the clip reaches 8 px past the plot on every side, and the drawing is in a box that is the plot
  const pad = dotsInSvg ? 8 : 0
  const out = { left: px(-pad), top: px(-pad), right: px(-pad), bottom: px(-pad) }
  const inner = (children: Node[]): Node[] => (pad ? [{ id: `${f.id}rp`, kind: 'box', name: 'Plot', slot: {}, style: { base: { position: 'absolute', inset: { left: px(pad), top: px(pad), right: px(pad), bottom: px(pad) } } }, children }] : children)
  const revealed = (children: Node[]): Node => ({
    id: `${f.id}rc`,
    kind: 'box',
    name: 'Reveal',
    slot: {},
    style: { base: { ...fillBox, ...(pad ? { inset: out } : {}), overflow: 'clip' } },
    motion: play(easeSteps((q) => ({ xPercent: -100 * (1 - q) }), 1500)),
    children: [{ id: `${f.id}ri`, kind: 'box', name: 'Revealed', slot: {}, style: { base: fillBox }, motion: play(easeSteps((q) => ({ xPercent: 100 * (1 - q) }), 1500)), children: inner(children) }],
  })
  const layer = plotBox(`${f.id}pl`, 'Series', f.how === 'reveal' ? [revealed(series)] : series, f.how === 'rise' ? { overflow: 'clip' } : {})

  // 12 px labels, centred on their point or band: percent of the plot's width, pulled back by half their own (`move`, which follows no reading direction)
  const step = thinStep(f.labels, 190, f.mode)
  const top = labelTop(f.tickMargin)
  const labels: Node = {
    id: `${f.id}lb`,
    kind: 'row',
    name: 'Axis labels',
    slot: {},
    style: { phone: { direction: 'row' }, base: { position: 'absolute', direction: 'row', ...(f.mode === 'points' ? { justify: 'between' as const } : {}), inset: { left: px(f.margin.l), right: px(f.margin.r), bottom: px(-slack(PHONE)) }, height: px(30 + f.margin.b - top) }, atWidth: [{ min: SW, decl: { inset: { left: px(f.margin.l), right: px(f.margin.r), bottom: px(-slack(WIDE)) } } }] },
    // a row of equal columns (one css class for all): a band's label is centred in its column; a point's label in a column of no width, the columns spread from edge to edge (`space-between`), so the first and last label hang over the plot's edge as recharts' do. A label that is thinned out leaves its column empty.
    children: f.labels.map((l, i): Node => ({ id: `${f.id}l${i}`, kind: 'column', name: 'Label place', slot: {}, style: { base: { align: 'center', ...(f.mode === 'points' ? { width: px(0) } : { width: 'fill' }) } }, children: i % step ? [] : [{ id: `${f.id}t${i}`, kind: 'text', name: `Label ${l}`, slot: {}, props: { level: 'p', runs: [{ text: l }] }, style: { base: { margin: 0, size: 12, lineHeight: 15 / 12, color: CHART_AXIS, nowrap: true } } }] })),
  }

  // the dots of a line are circles of each stroke design's own drawing (round 3b: no css, where 8 px boxes at percent positions were a class each)
  // recharts' LabelList: the text's baseline 12 px over the point (its box 24 px over it, the line box carrying 12 px of ascent); in the foreground colour
  const values: Node[] = f.valueLabels?.length
    ? [plotBox(`${f.id}vl`, 'Value labels', f.valueLabels.slice(0, 60).map((l, i): Node => placed(`${f.id}v${i}`, { inset: { left: pct(100 * l.x), top: pct(100 * l.y) }, move: { x: { n: -50, unit: '%' }, y: px(-24) } }, { id: `${f.id}u${i}`, kind: 'text', name: `Value ${l.text}`, slot: {}, props: { level: 'p', runs: [{ text: l.text }] }, style: { base: { margin: 0, size: 12, lineHeight: 15 / 12, color: c('foreground'), nowrap: true } } })))]
    : []
  return { id: `${f.id}ch`, kind: 'box', name: 'Chart', slot: {}, ...(f.state ? { state: f.state } : {}), style: { base: { width: 'fill', aspect: 16 / 9, position: 'relative', queryWidth: true } }, children: [...(grids.length ? [plotBox(`${f.id}gr`, 'Grid', grids)] : []), layer, ...(f.noLabels ? [] : [labels]), ...values, ...(f.legend ? [f.legend] : []), ...(f.floating ?? []), ...(overNodes?.length ? [plotBox(`${f.id}ov`, 'Overlay', overNodes)] : [])] }
}
