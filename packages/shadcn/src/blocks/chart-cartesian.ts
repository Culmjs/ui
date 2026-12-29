import type { Decl, Node, SceneMark } from '@culmjs/core'
import { c, CHART_AXIS } from '../palette.ts'
import { grid, thinStep, type Cartesian, type Prim } from './chart-geometry.ts'
import { easeSteps, PLAN2, play } from './chart-motion.ts'
import { CHART, iconNode, pct, px, shape } from './chart-parts.ts'
import type { IconName } from './icon-shape.ts'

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
/** The y axis ticks recharts keeps (read on the live site at the nine widths, `reference/charts/grid-capture.json`): 5 nice ticks, `interval: preserveEnd` drops a tick closer than 29 px to the one kept before it, and the tick next to the last one when it is closer than 41 less the top margin (a label is 24 px tall, 5 px apart; the last tick keeps room above it). So 3 lines (ticks 0, 2, 4) under 116 px of plot, 4 (0, 1, 2, 4) from there to 4 x the second limit, 5 above: the content widths where the plot reaches each are the two cuts. */
export const gridCuts = (m: { t: number; b: number }): [number, number] => {
  const h = (c: number) => Math.round((c * 9) / 16) - m.t - m.b - 30
  const from = (min: number) => { let c = 100; while (h(c) < min) c++; return c }
  return [from(4 * 29), from(4 * Math.max(29, 41 - m.t))]
}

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
  /** the paint order of recharts: each area's fill, then its line, then the next area's fill over that line (review I3): with this the fills are drawn in the strokes' shapes, at each of the four designs, in that order, and there is no shape of fills of its own */
  interleave?: boolean
  /** the curves, drawn at each of the four widths */
  strokes?: (w: number, h: number) => Prim[]
  /** bars: drawn at the two designs (their 4 px gap and corners are px) */
  bars?: (w: number, h: number) => Prim[]
  /** bars as boxes instead of a drawing (the right-to-left chart): a row of them mirrors with the page, as the labels and hover columns do */
  boxBars?: Node
  /** a chart of the component page: no card */
  bare?: boolean
  /** the content widths from which the grid has 4 and 5 lines (`gridCuts`); none: no grid */
  gridCuts?: [number, number]
  dotsOf?: (w: number, h: number) => Prim[]
  /** the dots are this lucide icon, 24 px and centred on the point, in the series' colour (line-dots-custom); `extra` marks (a disc) go on top of it */
  dotIcon?: { name: IconName; extra: SceneMark[] }
  /** a label over each point or bar (LabelList position top, offset 12): `x` and `y` are fractions of the plot's width and of its height from the top */
  valueLabels?: { x: number; y: number; text: string; below?: boolean; ink?: number; off?: number }[]
  /** the hover columns hold recharts' cursor band at `z: -1`: the chart box is then a stacking context, so the band stays over the card */
  cursor?: boolean
  /** the hover columns, in the plot's box */
  over?: Node[]
  /** the tooltip panels, children of the chart box, drawn under the hover columns (the pointer then always reaches a column: a panel takes none) */
  floating?: Node[]
  /** a y axis with its numbers down the left (area-axes: 3 ticks, the plot starts 60 px in): the ticks' fractions of the plot's height from the bottom and their text, right-aligned `gap` px left of the plot */
  yAxis?: { texts: string[]; gap: number }
  /** no x axis (no labels, and the plot takes the axis's 30 px: the row's margin.b is -30) */
  noLabels?: boolean
  /** the legend row (HTML at the chart's bottom; the plot's bottom margin leaves room for it) */
  legend?: Node
  /** the state the chart box holds (which tooltip is open) */
  state?: Node['state']
  /** a box of this height (px) and the card's width, not 16:9 (bar-interactive: 250). The plot is that less the margins and the 30 px axis, at every width: no rounding slack, five grid lines always. */
  fixed?: number
  /** fixed mode: one panel of bars per series, each shown by the card's state `tab` (a tab panel: core writes its role and name), drawn at each of `designs` (chart widths, with `cuts` between them); `bars` is not used */
  panels?: { tab: string; bars?: (w: number, h: number) => Prim[]; /** a curve (line-interactive): revealed from the left, drawn at each design */ strokes?: (w: number, h: number) => Prim[]; /** its filled areas (area-interactive), drawn once at the last design's width */ fill?: (w: number, h: number) => Prim[] }[]
  /** the state the panels follow (default `tab`: core's tab panels, each revealed again when shown); a Select's state has no tabs, and one reveal covers its panels (three reveals are 2.8 KB of css more) */
  panelState?: string
  /** fixed mode with panels of their own x labels (the demo's ranges have different days): each set shows with its panel's state value */
  labelSets?: { tab: string; labels: string[]; rows: { from?: number; to?: number; keep: number[]; shift: number }[] }[]
  designs?: { widths: number[]; cuts: number[] }
  /** fixed mode: the x labels as one row for each range of chart widths (`from` inclusive, `to` exclusive), each drawing only the labels its `keep` names, `shift` px left for the last (recharts moves a last label in off the chart's edge) */
  labelRows?: { from?: number; to?: number; keep: number[]; shift: number }[]
}

/** recharts draws into an svg of the container's height rounded (223.875 is 224): the plot is that less the margins and the axis. */
export const plotOf = (m: Margin, content: number, fixed?: number) => ({ w: content - m.l - m.r, h: (fixed ?? Math.round((content * 9) / 16)) - m.t - m.b - 30 })
/** How far the rounded svg height is from the box's at a design width: the plot box and the labels move by it, so the plot is exactly the design's there. */
export const slack = (content: number, fixed?: number) => (fixed ? 0 : Math.round((content * 9) / 16) - (content * 9) / 16)
const flat = (draw: (c: Cartesian) => Prim[], w: number, h: number): Prim[] => draw({ w, h: h + 30, margin: { t: 0, r: 0, b: 0, l: 0 } })
const edges = (m: Margin, d = 0) => ({ left: px(m.l), top: px(m.t), right: px(m.r), bottom: px(+(30 + m.b - d).toFixed(3)) })

const motion400 = (h: number) => play(easeSteps((q) => ({ yPx: Math.round(h * (1 - q)) }), 400, { plan: PLAN2 }))

export const stretch = (id: string, view: [number, number], prims: Prim[], label: string, extra: Decl = {}): Node => {
  const s = shape(id, view, prims, label, { height: 'fill', position: 'absolute', inset: { left: px(0), top: px(0), right: px(0), bottom: px(0) }, ...extra }) // absolute: the shapes of a plot lie over each other
  return { ...s, props: { ...s.props!, fit: 'stretch' } }
}

/** Show a node between `from` (inclusive) and `to` (exclusive) px of content: hidden otherwise. A node has up to 4 width layers. */
export const between = (n: Node, from: number | undefined, to: number | undefined): Node => {
  const atWidth = [...(from !== undefined ? [{ min: from, decl: { hidden: false } }] : []), ...(to !== undefined ? [{ min: to, decl: { hidden: true } }] : [])]
  return { ...n, style: { ...n.style, base: { ...(n.style!.base as Decl), ...(from !== undefined ? { hidden: true } : {}) }, ...(atWidth.length ? { atWidth } : {}) } }
}

/** The label row's text box starts under the axis line by the tick margin plus 2.52 px (recharts' text is tickMargin + 6 under it with a 0.71 em baseline shift; the HTML line box carries 12 px of ascent: read on the references, the rows of ink are the same). */
const labelTop = (tickMargin: number) => tickMargin + 2.52
/** A box that places a child (its left, top and offset are the only css that differs between the labels, the dots, the value labels of a chart): the children share one rule. */
const placed = (id: string, at: { inset: Decl['inset']; move: Decl['move'] }, child: Node): Node => ({ id, kind: 'box', name: 'Place', slot: {}, style: { base: { position: 'absolute', ...at } }, children: [child] })

export function cartesian(f: Cart): Node {
  const SW = SWAP
  // a chart of the component page is not in a card: its box is the whole width (448 and 342 px read live), never under 200 px tall (`min-h-[200px]`)
  const narrow = f.bare ? 342 : PHONE
  const broad = f.bare ? 448 : WIDE
  const tall = (content: number) => (f.bare && content === narrow ? 200 : f.fixed)
  const plotBox = (id: string, name: string, children: Node[], extra: Decl = {}): Node => ({ id, kind: 'box', name, slot: {}, style: { base: { position: 'absolute', inset: edges(f.margin, slack(narrow, tall(narrow))), ...extra }, ...(f.fixed ? {} : { atWidth: [{ min: SW, decl: { inset: edges(f.margin, slack(broad, f.fixed)) } }] }) }, children })
  const fillBox = { position: 'absolute' as const, inset: { left: px(0), top: px(0), right: px(0), bottom: px(0) } }
  // a dot paints under every column's tooltip, a later column's dot too (recharts' tooltip is over its whole svg), and still over the lines
  // a line's dots are round whatever the width: boxes in the hover columns (x is the column's middle: one class for all; only the height is a class of its own), and where the chart has no hover columns they are circles of the stretched drawing (an ellipse a little off a circle away from the design's width: up to 16% at 340 px)
  const dp0 = plotOf(f.margin, WIDE, f.fixed)
  const allCircles = f.dotsOf ? f.dotsOf(dp0.w, dp0.h).filter((q): q is Extract<Prim, { t: 'circle' }> => q.t === 'circle') : []
  // a chart of more than 40 points draws no dots (a dot of its own colour is a mark of its own: a shape holds 64)
  const circles = allCircles.length <= 40 ? allCircles : []
  const colRow = f.over?.[0]
  const dotsInSvg = !!f.dotsOf && circles.length > 0 && !(colRow?.children && colRow.children.length === circles.length && circles.length > 0)
  // below zero inside the row of columns' own layer (chart-tooltip.ts). Dots of one colour share a class, so it is said there once; dots of six colours have six, and each place (11 B) is cheaper than each dot (29 B)
  const oneInk = new Set(circles.map((d) => JSON.stringify(d.fill))).size < 2
  const onDot = oneInk ? ({ position: 'relative', z: -1 } as const) : {}
  const onPlace = oneInk ? {} : ({ z: -1 } as const)
  const overNodes: Node[] | undefined = f.over && f.dotsOf && circles.length > 0 && !dotsInSvg && colRow?.children
    ? [{ ...colRow, children: colRow.children.map((col, i): Node => { const d = circles[i]; const R = d.r + d.sw / 2; return { ...col, children: [{ id: `${f.id}d${i}`, kind: 'box', name: 'Dot place', slot: {}, style: { base: { position: 'absolute', ...onPlace, inset: { left: pct(50), top: pct((100 * d.cy) / dp0.h) } } }, children: [f.dotIcon ? (() => { const ic = iconNode(`${f.id}e${i}`, f.dotIcon.name, 24, CHART[d.fill && typeof d.fill === 'object' ? d.fill.series % CHART.length : 0], f.dotIcon.extra); return { ...ic, style: { base: { ...(ic.style!.base as Decl), ...onDot, move: { x: px(-12), y: px(-12) } } } } })() : { id: `${f.id}e${i}`, kind: 'box', name: 'Dot', slot: {}, style: { base: { ...onDot, move: { x: px(-R), y: px(-R) }, width: px(2 * R), height: px(2 * R), radius: R, border: { width: R, color: CHART[d.fill && typeof d.fill === 'object' ? d.fill.series % CHART.length : 0] } } } }] }, ...(col.children ?? [])] } }) }, ...f.over.slice(1)]
    : f.over

  // the grid: 3, 4 or 5 lines by the plot's height (gridCuts), each drawn at a width in its range that the card widths of the demos fall at (292, 340, 398), so that a line is as thick as recharts' at them; an svg that does not clip the half of a line that straddles the plot's edge
  const gridOf = (content: number, key: string, keep: number[], from: number | undefined, to: number | undefined): Node => {
    const p = plotOf(f.margin, content, tall(content))
    // with no top margin (an area, a line) recharts' svg clips the top line to its lower half: that half is a 1 px row at a quarter of the border's strength, not a line that would be drawn whole above the plot
    const lines = flat((cc) => grid(cc, keep), p.w, p.h).filter((l) => !(f.margin.t === 0 && l.t === 'line' && l.y1 < 0.5))
    const g = stretch(`${f.id}g${key}`, [p.w, p.h], lines, '', { width: 'fill', overflow: 'visible' })
    return between(g, from, to)
  }
  const topHalf: Node[] = f.margin.t === 0 ? [{ id: `${f.id}gt`, kind: 'box', name: 'Top grid line', slot: {}, style: { base: { position: 'absolute', inset: { left: px(0), top: px(0), right: px(0) }, height: px(1), bg: { style: 'shadcn-border', alpha: 0.25 } } } }] : []
  const [c4, c5] = f.gridCuts ?? [0, 0]
  const linesAt = (h: number) => (h >= 4 * Math.max(29, 41 - f.margin.t) ? [0, 1, 2, 3, 4] : h >= 4 * 29 ? [0, 1, 2, 4] : [0, 2, 4]) // gridCuts' limits
  const grids: Node[] = f.bare && f.gridCuts
    ? [gridOf(narrow, '5', linesAt(plotOf(f.margin, narrow, tall(narrow)).h), undefined, SW), gridOf(broad, '6', linesAt(plotOf(f.margin, broad, f.fixed).h), SW, undefined)] // the component page's charts stand at two heights: the lines recharts keeps at each
    : f.fixed && f.gridCuts
    ? [gridOf(WIDE, '5', [0, 1, 2, 3, 4], undefined, undefined), ...topHalf] // a fixed height has five lines at every width
    : f.gridCuts
    ? [gridOf(Math.min(PHONE, c4 - 1), '3', [0, 2, 4], undefined, c4 >= 2000 ? undefined : c4), ...(c5 > c4 ? [gridOf(PHONE >= c4 && PHONE < c5 ? PHONE : Math.min(Math.max(340, c4), c5 - 1), '4', [0, 1, 2, 4], c4, c5)] : []), ...(c5 >= 2000 ? [] : c5 < SWAP ? [gridOf(PHONE, '5', [0, 1, 2, 3, 4], c5, SWAP), gridOf(WIDE, '6', [0, 1, 2, 3, 4], SWAP, undefined)] : [gridOf(Math.max(WIDE, c5), '5', [0, 1, 2, 3, 4], c5, undefined)]), ...topHalf]
    : []

  const series: Node[] = []
  if (f.fill && !f.interleave) {
    const p = plotOf(f.margin, WIDE, f.fixed)
    series.push(stretch(`${f.id}f`, [p.w, p.h], f.fill(p.w, p.h), f.name, { width: 'fill' }))
  }
  if (f.strokes) {
    STROKE_DESIGNS.forEach((content, i) => {
      const p = plotOf(f.margin, content, f.fixed)
      const s = stretch(`${f.id}k${i}`, [p.w, p.h], [...(f.interleave && f.fill ? f.fill(p.w, p.h).flatMap((fl, k) => [fl, f.strokes!(p.w, p.h)[k]]) : f.strokes!(p.w, p.h)), ...(dotsInSvg ? f.dotsOf!(p.w, p.h).filter((q) => q.t === 'circle') : [])], f.fill && !f.interleave ? '' : f.name, { width: 'fill', ...(f.dotsOf ? { overflow: 'visible' as const } : {}) })
      series.push(between(s, i === 0 ? undefined : STROKE_CUTS[i - 1], i === STROKE_DESIGNS.length - 1 ? undefined : STROKE_CUTS[i]))
    })
  }
  const strokePanels: { box: Node; kids: Node[] }[] = []
  if (f.panels?.some((pn) => pn.strokes)) {
    const { widths, cuts } = f.designs!
    f.panels.forEach((pn, k) => strokePanels.push({ box: { id: `${f.id}rs${k}`, kind: 'box', name: 'Series panel', slot: {}, ...(f.panelState ? {} : { props: { tabs: 'panel' } }), style: { base: { ...fillBox, hidden: true }, when: [{ state: f.panelState ?? 'tab', is: pn.tab, decl: { hidden: false } }] } }, kids: [...(pn.fill ? [(() => { const p = plotOf(f.margin, widths[widths.length - 1], f.fixed); return stretch(`${f.id}${k}f`, [p.w, p.h], pn.fill!(p.w, p.h), f.name, { width: 'fill' }) })()] : []), ...widths.map((w, i) => { const p = plotOf(f.margin, w, f.fixed); return between(stretch(`${f.id}${k}d${i}k`, [p.w, p.h], pn.strokes!(p.w, p.h), pn.fill ? '' : f.name, { width: 'fill' }), i ? cuts[i - 1] : undefined, i < cuts.length ? cuts[i] : undefined) })] }))
  } else if (f.bars || f.panels || f.boxBars) {
    const mk = (bars: (w: number, h: number) => Prim[], content: number, key: string, hidden: boolean): Node => {
      const p = plotOf(f.margin, content, tall(content))
      const s = stretch(`${f.id}${key}b`, [p.w, p.h], bars(p.w, p.h), f.name, { width: 'fill' })
      return between(s, hidden ? SW : undefined, hidden ? undefined : SW)
    }
    // the bars rise from under the axis, the two designs together (one box, one motion, one set of keyframes): from the wide design's plot height down, in the plot's clip, over 0.4 s on CSS `ease`
    const rise = motion400(plotOf(f.margin, broad, f.fixed).h)
    if (f.panels) {
      // a panel for each series, hidden but for its tab's state (core's tabs): it is shown, so its animation starts again, whenever its tab is chosen (a CSS animation starts when the box stops being `display: none`)
      const { widths, cuts } = f.designs!
      f.panels.forEach((pn, k) => series.push({ id: `${f.id}rs${k}`, kind: 'box', name: 'Rise', slot: {}, props: { tabs: 'panel' }, style: { base: { ...fillBox, hidden: true }, when: [{ state: 'tab', is: pn.tab, decl: { hidden: false } }] }, motion: rise, children: widths.map((w, i) => between(stretch(`${f.id}${k}d${i}b`, [plotOf(f.margin, w, f.fixed).w, plotOf(f.margin, w, f.fixed).h], pn.bars!(plotOf(f.margin, w, f.fixed).w, plotOf(f.margin, w, f.fixed).h), f.name, { width: 'fill' }), i ? cuts[i - 1] : undefined, i < cuts.length ? cuts[i] : undefined)) }))
    } else series.push({ id: `${f.id}rs`, kind: 'box', name: 'Rise', slot: {}, style: { base: fillBox }, motion: rise, children: f.boxBars ? [f.boxBars] : [mk(f.bars!, narrow, 'p', false), mk(f.bars!, broad, 'w', true)] })
  }

  // drawn in: an area and a line are revealed by a clip that moves in from the left while its content moves out of it (the chart stands still, nothing covers it); bars rise inside a clip at the plot's edge
  // a line's dots hang over the plot's edge (a dot is 8 px and its first and last are on the edge): the clip reaches 8 px past the plot on every side, and the drawing is in a box that is the plot
  const pad = dotsInSvg ? 8 : 0
  const out = { left: px(-pad), top: px(-pad), right: px(-pad), bottom: px(-pad) }
  const inner = (children: Node[]): Node[] => (pad ? [{ id: `${f.id}rp`, kind: 'box', name: 'Plot', slot: {}, style: { base: { position: 'absolute', inset: { left: px(pad), top: px(pad), right: px(pad), bottom: px(pad) } } }, children }] : children)
  const revealed = (children: Node[], sfx = ''): Node => ({
    id: `${f.id}rc${sfx}`,
    kind: 'box',
    name: 'Reveal',
    slot: {},
    style: { base: { ...fillBox, ...(pad ? { inset: out } : {}), overflow: 'clip' } },
    motion: play(easeSteps((q) => ({ xPercent: -100 * (1 - q) }), 1500)),
    children: [{ id: `${f.id}ri${sfx}`, kind: 'box', name: 'Revealed', slot: {}, style: { base: fillBox }, motion: play(easeSteps((q) => ({ xPercent: 100 * (1 - q) }), 1500)), children: inner(children) }],
  })
  const layer = plotBox(`${f.id}pl`, 'Series', strokePanels.length ? (f.panelState ? [revealed(strokePanels.map((p) => ({ ...p.box, children: p.kids })))] : strokePanels.map((p, k) => ({ ...p.box, children: [revealed(p.kids, String(k))] }))) : f.how === 'reveal' ? [revealed(series)] : series, f.how === 'rise' ? { overflow: 'clip' } : {})

  // 12 px labels, centred on their point or band: percent of the plot's width, pulled back by half their own (`move`, which follows no reading direction)
  const step = thinStep(f.labels, PHONE - f.margin.l - f.margin.r, f.mode)
  const top = labelTop(f.tickMargin)
  const labelRow = (key: string, keep: (i: number) => boolean, shift = 0): Node => ({
    id: `${f.id}lb${key}`,
    kind: 'row',
    name: 'Axis labels',
    slot: {},
    style: { phone: { direction: 'row' }, base: { position: 'absolute', direction: 'row', ...(f.mode === 'points' ? { justify: 'between' as const } : {}), inset: { left: px(f.margin.l), right: px(f.margin.r), bottom: px(-slack(narrow, tall(narrow))) }, height: px(+(30 + f.margin.b - top).toFixed(3)) }, ...(f.fixed ? {} : { atWidth: [{ min: SW, decl: { inset: { left: px(f.margin.l), right: px(f.margin.r), bottom: px(-slack(broad, f.fixed)) } } }] }) },
    // a row of equal columns (one css class for all): a band's label is centred in its column; a point's label in a column of no width, the columns spread from edge to edge (`space-between`), so the first and last label hang over the plot's edge as recharts' do. A label that is thinned out leaves its column empty.
    children: f.labels.map((l, i): Node => ({ id: `${f.id}${key}l${i}`, kind: 'column', name: 'Label place', slot: {}, style: { base: { align: 'center', ...(f.mode === 'points' ? { width: px(0) } : { width: 'fill' }) } }, children: keep(i) ? [{ id: `${f.id}${key}t${i}`, kind: 'text', name: `Label ${l}`, slot: {}, props: { level: 'p', runs: [{ text: l }] }, style: { base: { margin: 0, size: 12, lineHeight: 15 / 12, color: CHART_AXIS, nowrap: true, ...(shift && i === f.labels.length - 1 ? { move: { x: px(+(-shift).toFixed(3)), y: px(0) } } : {}) } } }] : [] })),
  })
  // fixed mode: a row for each range of widths (which labels recharts keeps depends on the width, in steps of about 60 px: the row of a range draws the labels recharts keeps at the range's narrowest width, so never two that touch)
  // a row for few labels among many bands: a column for each kept label as wide as the bands from the one after the label before to its own (a percent of the row: the plot), and in it a box of its own band's width (a percent of the column) holding the label: 3 nodes a label, where a place for each of 91 bands is 91 a row
  const sparseRow = (key: string, keep: number[], shift: number, names = f.labels): Node => {
    const n = names.length
    const row = labelRow(key, () => false)
    return { ...row, children: keep.map((i, j): Node => {
      // bands: the span runs from the band after the previous label to this label's own, a band wide box at its end; points: from the previous label's point to this one's (the first from the plot's edge), a box of no width at its end
      const points = f.mode === 'points'
      const g = points ? i - (j ? keep[j - 1] : 0) : i - (j ? keep[j - 1] : -1)
      return { id: `${f.id}${key}c${i}`, kind: 'row', name: 'Label span', slot: {}, style: { phone: { direction: 'row' }, base: { direction: 'row', justify: 'end', width: pct((100 * g) / (points ? n - 1 : n)) } }, children: [{ id: `${f.id}${key}b${i}`, kind: 'column', name: 'Label place', slot: {}, style: { base: { align: 'center', width: points ? px(0) : pct(100 / g) } }, children: [{ id: `${f.id}${key}t${i}`, kind: 'text', name: `Label ${names[i]}`, slot: {}, props: { level: 'p', runs: [{ text: names[i] }] }, style: { base: { margin: 0, size: 12, lineHeight: 15 / 12, color: CHART_AXIS, nowrap: true, ...(shift && i === n - 1 ? { move: { x: px(+(-shift).toFixed(3)), y: px(0) } } : {}) } } }] }] }
    }) }
  }
  const labelSets: Node[] = (f.labelSets ?? []).map((ls, k) => ({ id: `${f.id}ls${k}`, kind: 'box', name: 'Axis labels of a range', slot: {}, style: { base: { ...fillBox, hidden: true }, when: [{ state: f.panelState ?? 'tab', is: ls.tab, decl: { hidden: false } }] }, children: ls.rows.map((r, j) => between(sparseRow(`${k}x${j}`, r.keep, r.shift, ls.labels), r.from, r.to)) }))
  const labels: Node[] = f.labelSets ? labelSets : f.labelRows ? f.labelRows.map((r, k) => between(sparseRow(String(k), r.keep, r.shift), r.from, r.to)) : [labelRow('', (i) => i % step === 0)]

  // the dots of a line are circles of each stroke design's own drawing (round 3b: no css, where 8 px boxes at percent positions were a class each)
  // recharts' LabelList: the text's baseline 12 px over the point (its box 24 px over it, the line box carrying 12 px of ascent); in the foreground colour
  const values: Node[] = f.valueLabels?.length
    ? [plotBox(`${f.id}vl`, 'Value labels', f.valueLabels.slice(0, 60).map((l, i): Node => placed(`${f.id}v${i}`, { inset: { left: pct(100 * l.x), top: pct(100 * l.y) }, move: { x: { n: -50, unit: '%' }, y: px(l.below ? 1.5 : -(12 + (l.off ?? 12))) } }, { id: `${f.id}u${i}`, kind: 'text', name: `Value ${l.text}`, slot: {}, props: { level: 'p', runs: [{ text: l.text }] }, style: { base: { margin: 0, size: 12, lineHeight: 15 / 12, color: l.ink !== undefined ? CHART[l.ink % CHART.length] : c('foreground'), nowrap: true } } })))]
    : []
  // the y axis's numbers: boxes of no height spread from the plot's top to its bottom (`space-between`), each centred on its tick
  // (each number is 0.5 px above the position recharts' y puts it at, which is the half pixel that rounds an HTML baseline onto the pixel recharts' SVG text lands on: read at 448 and 342 px, the three numbers of area-axes)
  const yLabels: Node[] = f.yAxis
    ? [{ id: `${f.id}yx`, kind: 'column', name: 'Y axis', slot: {}, style: { base: { position: 'absolute', justify: 'between', inset: { left: px(0), top: px(f.margin.t), bottom: px(30 + f.margin.b - slack(PHONE, f.fixed)) }, width: px(Math.max(0, f.margin.l - f.yAxis.gap)), align: 'end' }, atWidth: [{ min: SW, decl: { inset: { left: px(0), top: px(f.margin.t), bottom: px(30 + f.margin.b - slack(WIDE, f.fixed)) } } }] }, children: f.yAxis.texts.map((t, i): Node => ({ id: `${f.id}yy${i}`, kind: 'column', name: 'Tick', slot: {}, style: { base: { height: px(0), width: 'fill', align: 'end', justify: 'center' } }, children: [{ id: `${f.id}yt${i}`, kind: 'text', name: `Tick ${t}`, slot: {}, props: { level: 'p', runs: [{ text: t }] }, style: { base: { margin: 0, size: 12, lineHeight: 15 / 12, color: CHART_AXIS, nowrap: true, move: { x: px(0), y: px(i === 0 && f.margin.t < 8 ? 8.26 - f.margin.t : -0.74) } } } }] })) }]
    : []
  return { id: `${f.id}ch`, kind: 'box', name: 'Chart', slot: {}, ...(f.state ? { state: f.state } : {}), style: { base: { width: 'fill', ...(f.fixed ? { height: px(f.fixed) } : { aspect: 16 / 9, ...(f.bare ? { minHeight: px(200) } : {}) }), position: 'relative', queryWidth: true, ...(f.cursor ? { z: 0 } : {}) } }, children: [...(grids.length ? [plotBox(`${f.id}gr`, 'Grid', grids)] : []), layer, ...(f.noLabels ? [] : labels), ...yLabels, ...values, ...(f.legend ? [f.legend] : []), ...(f.floating ?? []), ...(overNodes?.length ? [plotBox(`${f.id}ov`, 'Overlay', overNodes)] : [])] }
}
