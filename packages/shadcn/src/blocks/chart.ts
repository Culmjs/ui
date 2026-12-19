import type { BlockDef, Color, Decl, Node, SceneMark, Setting, SettingFn } from '@culmjs/core'
import { c, CHART_AXIS, CHART_COLOURS, CHART_GREY } from '../palette.ts'
import { cardValues } from '../styles/card.ts'
import { area, bars, donut, grid, lineDots, radar, radial, radialRest, thinStep, type Cartesian, type Ink, type Prim, type SeriesData } from './chart-geometry.ts'

// shadcn charts (new-york-v4/charts/*.tsx + ui/chart.tsx at c666d3cf): recharts drawn at build and edit time. The geometry is chart-geometry.ts (checked number by number against the svg the live site draws); this file is the card, the shape marks and the `data` setting that re-runs the geometry (a SettingFn: the block's shape is computed from the data, not stored as a picture).
// Pilot (task-w3-charts-pilot.md). Colours: the five chart colours are palette-less here (the palette is full and is not changed by the pilot): the site's own blue ramp as hex, which is the same in light and dark on the site. `CHART` is what themes.ts's chart-1..5 become when the palette holds them (SOURCE.md gap theme-chart-sidebar).

/** chart-1..5 of the site as read live (the blue ramp, one value for light and dark): oklch(0.809 0.105 251.813), (0.623 0.214 259.815), (0.546 0.245 262.881), (0.488 0.243 264.376), (0.424 0.199 265.638). */
export const CHART: readonly Color[] = CHART_COLOURS

const px = (n: number) => ({ n, unit: 'px' as const })

/** What each ink is painted with. `border/50` is Tailwind's `stroke-border/50`; the radar's labels keep recharts' own `#808080`. */
export const inkColour = (i: Ink): Color => {
  if (typeof i === 'object') return CHART[i.series]
  return { grid: { style: 'shadcn-border', alpha: 0.5 }, border: c('border'), axis: CHART_AXIS, // the site draws the axis labels #666 in light and dark: ui/chart.tsx's `[&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground` finds no text (recharts 3 puts the labels outside the tick group), so recharts' own attribute stays (read live, computed fill rgb(102, 102, 102) in both schemes)
    grey: CHART_GREY, track: c('muted'), foreground: c('foreground'), 'muted-foreground': c('muted-foreground') }[i] as Color
}

/** The primitives as the marks of one scene shape. A shape holds 64 marks and a path 8,000 characters: consecutive paths of one ink (the bars of a series) are joined into one mark, and the dots of a line into one path of circles, cut at 7,900 characters. A text mark's `at` is its baseline: recharts' `dy 0.71em` is already in y. */
export function marks(prims: Prim[]): SceneMark[] {
  const out: SceneMark[] = []
  const key = (p: Prim) => (p.t === 'path' && !p.stroke ? JSON.stringify([p.fill, p.fillOpacity]) : p.t === 'circle' ? JSON.stringify(['c', p.fill, p.stroke, p.sw]) : undefined)
  let run: { k: string; d: string; prim: Prim } | undefined
  const flush = () => {
    if (!run) return
    const p = run.prim
    out.push(p.t === 'circle'
      ? { path: run.d, fill: inkColour(p.fill), stroke: { color: inkColour(p.stroke), width: p.sw } }
      : { path: run.d, fill: (p as { fill?: Ink }).fill ? inkColour((p as { fill: Ink }).fill) : 'none', ...((p as { fillOpacity?: number }).fillOpacity !== undefined ? { opacity: (p as { fillOpacity: number }).fillOpacity } : {}) })
    run = undefined
  }
  const circle = (p: Extract<Prim, { t: 'circle' }>) => `M${+(p.cx - p.r).toFixed(4)},${p.cy}a${p.r},${p.r},0,1,0,${p.r * 2},0a${p.r},${p.r},0,1,0,${-p.r * 2},0Z`
  for (const p of prims) {
    const k = key(p)
    if (k !== undefined) {
      const d = p.t === 'circle' ? circle(p) : (p as { d: string }).d
      if (run && run.k === k && run.d.length + d.length < 7900 && !(p.t === 'path' && p.fillOpacity !== undefined && false)) run.d += d
      else { flush(); run = { k, d, prim: p } }
      continue
    }
    flush()
    if (p.t === 'line') out.push({ line: [p.x1, p.y1, p.x2, p.y2], stroke: { color: inkColour(p.ink), width: 1 } })
    else if (p.t === 'text') out.push({ label: p.s, at: [p.x, p.y], anchor: p.anchor, size: p.size, fill: inkColour(p.ink), ...(p.weight ? { weight: p.weight } : {}) })
    else if (p.t === 'path') out.push({ path: p.d, fill: p.fill ? inkColour(p.fill) : 'none', ...(p.stroke ? { stroke: { color: inkColour(p.stroke), width: p.sw ?? 1 } } : {}), ...(p.fillOpacity !== undefined ? { opacity: p.fillOpacity } : {}) })
  }
  flush()
  return out
}

const text = (id: string, level: string, words: string, base: Record<string, unknown>): Node => ({ id, kind: 'text', name: id[0].toUpperCase() + id.slice(1), slot: {}, props: { level, runs: [{ text: words }] }, style: { base } })

/** A polyline stroked `w` wide with round caps and joins, as one filled path (a shape's own stroke has butt caps and miter joins, where lucide's icons are round): a quad per segment and a disc per vertex, all wound the same way so the nonzero fill is their union. */
export function capsules(polys: [number, number][][], w: number): string {
  const r = w / 2
  const f = (n: number) => String(+n.toFixed(3))
  let d = ''
  for (const pts of polys) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i]
      const [x1, y1] = pts[i + 1]
      const len = Math.hypot(x1 - x0, y1 - y0)
      const nx = ((y1 - y0) / len) * r
      const ny = (-(x1 - x0) / len) * r
      const q = [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]]
      const area = q.reduce((a, [x, y], k) => a + (x * q[(k + 1) % 4][1] - q[(k + 1) % 4][0] * y), 0)
      if (area > 0) q.reverse() // anticlockwise on screen, as the discs below
      d += `M${q.map(([x, y]) => `${f(x)},${f(y)}`).join('L')}Z`
    }
    for (const [x, y] of pts) d += `M${f(x - r)},${f(y)}A${r},${r},0,1,0,${f(x + r)},${f(y)}A${r},${r},0,1,0,${f(x - r)},${f(y)}Z`
  }
  return d
}
/** lucide's trending-up (stroke 2, round) as a 16 px shape. */
const TRENDING = capsules([[[16, 7], [22, 7], [22, 13]], [[22, 7], [13.5, 15.5], [8.5, 10.5], [2, 17]]], 2)
const trending: Node = {
  id: 'trend',
  kind: 'shape',
  name: 'Trending up',
  slot: {},
  props: { geometry: { type: 'scene', view: [24, 24] }, marks: [{ path: TRENDING, fill: c('foreground') }], label: 'Trending up' },
  style: { base: { width: px(16), height: px(16) } },
}

export type CardText = { title: string; description: string; line1: string; line2: string }

/** The New York card around a chart: CardHeader, CardContent, CardFooter, as card.ts draws them (the card's 24 px padding and gap; `items-start` footer rows of text-sm). `content` is the chart's own node(s). */
function card(t: CardText | Pick<CardText, 'title' | 'description'>, content: Node[], o: { centred?: boolean; top?: boolean; headPad?: number } = {}): Node {
  const v = cardValues['new-york']
  const head: Node = {
    id: 'head',
    kind: 'column',
    name: 'Head',
    slot: {},
    style: { base: { gap: v.headGap, ...(o.headPad ? { padding: [0, 0, o.headPad, 0] as [number, number, number, number] } : {}) } }, // CardHeader's `items-center` is a grid's align-items: the text stays at the start
    children: [
      text('title', 'h3', t.title, { size: v.title.size, weight: v.title.weight, lineHeight: v.title.lineHeight }),
      text('description', 'p', t.description, { size: 14, lineHeight: 20 / 14, color: c('muted-foreground') }),
    ],
  }
  const line = (id: string, words: string, muted: boolean, withIcon: boolean): Node => ({
    id,
    kind: 'row',
    name: 'Line',
    slot: {},
    style: { base: { gap: 8, align: o.top && !muted ? 'start' : 'center', ...(o.centred ? { justify: 'center' as const } : {}) }, phone: { direction: 'row' } }, // a row folds to a column on a phone unless its phone layer says row
    children: [text(`${id}t`, 'p', words, { size: 14, lineHeight: 1, ...(muted ? { color: c('muted-foreground') } : { weight: 500 }), margin: 0 }), ...(withIcon ? [structuredClone(trending)] : [])],
  })
  const foot: Node = {
    id: 'foot',
    kind: 'column',
    name: 'Footer',
    slot: o.centred ? { align: 'center' } : {},
    style: { base: { gap: 8, ...(o.centred ? { align: 'center' as const } : {}) } },
    children: [line('l1', (t as CardText).line1, false, true), line('l2', (t as CardText).line2, true, false)],
  }
  return {
    id: 'root',
    kind: 'column',
    name: 'Chart card',
    slot: {},
    style: { base: { padding: v.pad, gap: v.gap, radius: v.radius, border: { width: 1, color: c('border') }, bg: c('card'), color: c('card-foreground'), shadow: { style: 'shadcn-shadow-sm' } } },
    children: [head, { id: 'content', kind: 'column', name: 'Content', slot: {}, style: { base: { width: 'fill', queryWidth: true, position: 'relative', ...(o.centred ? { align: 'center' as const } : {}) } }, children: content }, ...('line1' in t ? [foot] : [])],
  }
}

/** One chart shape. The two widths of a cartesian chart are two shapes; `atWidth` of the content column shows the one that fits (recharts re-lays out on resize, a shape cannot). */
const shape = (id: string, view: [number, number], prims: Prim[], label: string, extra: Decl = {}): Node => ({
  id,
  kind: 'shape',
  name: 'Chart',
  slot: {},
  props: { geometry: { type: 'scene', view }, marks: marks(prims), ...(label ? { label } : {}) }, // no label: core marks the svg aria-hidden
  style: { base: { width: 'fill', ...extra } },
})

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June']
const slice3 = (s: string) => s.slice(0, 3)
const pct = (n: number) => ({ n: +n.toFixed(3), unit: '%' as const })

/** How a cartesian chart draws itself in: recharts clips an area and a line left to right (a clip rect growing over 1.5 s) and grows bars from the axis (about 0.4 s); here a card-coloured cover wipes off to the right (tier 1: a CSS animation, no script), and the bars rise from under the axis inside a clip. `ease-out` is core's curve (cubic-bezier(.333,.667,.667,1)): recharts' is CSS `ease` (.25,.1,.25,1), see task-w3-charts-pilot.md. */
export type Draw = 'wipe' | 'rise'
const DRAW_MS = { wipe: 1500, rise: 400 }
/** A rise is `yPx` only (core's frames have no percent for y): from deeper than the tallest plot a card wide enough to be drawn has (a 700 px card: 380). */
const RISE_FROM = 400

/** What a cartesian chart is drawn from. `margin` is recharts' (px: 12 left and right on an area, 5 all round on bars); the axis is 30 px under the plot. `plot` gives the series' primitives, `grid` its horizontal lines, both in the plot's own coordinates (0,0 at its corner) for a plot of `w` x `h` px. */
type Fluid = {
  id: string
  margin: Cartesian['margin']
  mode: 'points' | 'bands'
  labels: string[]
  /** the content widths (the card less 50 px) the geometry is drawn at: recharts' layout is exact there. [wide, phone] */
  designs: [{ content: number }, { content: number }]
  /** draw the series at both (bars: their gap and corner radius are px, so a chart narrower than the midpoint is drawn from the phone's); false: one drawing, stretched (a curve and an area are linear in the plot) */
  twoSeries: boolean
  series: (w: number, h: number) => Prim[]
  how: Draw
  name: string
  /** the content width from which the grid has 5 lines (the plot is 150 px high); under it 4 */
  grid5?: number
  /** the dots of a line: circles at the geometry's positions, drawn as 8 px boxes at percent positions (a shape's circle would stretch into an oval); a chart of more than 24 dots has none (every dot is its own css class, and recharts' own long-series demos draw none) */
  dotsOf?: (w: number, h: number) => Prim[]
  /** a node placed over the plot (the tooltip), in the plot's box */
  over?: Node[]
}
/** recharts draws into an svg of the container's height rounded (223.875 is 224, 164.25 is 164): the plot is that less the margins and the axis. */
const plotOf = (f: Fluid, content: number) => ({ w: content - f.margin.l - f.margin.r, h: Math.round((content * 9) / 16) - f.margin.t - f.margin.b - 30 })
/** How far the rounded svg height is from the box's, at a design width: the plot box and the labels sit that much lower or higher, so the plot is exactly the design's size there (a chart of any other width has less than half a pixel of it left). */
const slack = (content: number) => Math.round((content * 9) / 16) - (content * 9) / 16
/** The geometry functions lay a chart out in a box with margin and axis; asked for a plot of w x h with no margin (and 30 px of axis, which is dropped) they answer in the plot's own coordinates. */
const flat = (draw: (c: Cartesian) => Prim[], w: number, h: number): Prim[] => draw({ w, h: h + 30, margin: { t: 0, r: 0, b: 0, l: 0 } })
const edges = (m: Cartesian['margin'], d = 0) => ({ left: px(m.l), top: px(m.t), right: px(m.r), bottom: px(+(30 + m.b - d).toFixed(3)) })
const stretch = (id: string, view: [number, number], prims: Prim[], label: string, extra: Decl = {}): Node => ({ ...shape(id, view, prims, label, { height: 'fill', ...extra }), props: { geometry: { type: 'scene', view }, fit: 'stretch', marks: marks(prims), ...(label ? { label } : {}) } })

/** A cartesian chart laid out as recharts does: a 16:9 box the card's width; the plot inside it at fixed px margins, filling the rest; 12 px labels as HTML text at percent positions of the plot (so they stay 12 px and sit on their point or band at any width); the series, and the grid, as shapes that stretch to the plot (`fit: stretch`) with the geometry drawn at a content width recharts is exact at. The grid has 4 or 5 lines by width, as recharts' does. */
function fluid(f: Fluid): Node[] {
  const [wide, phone] = f.designs
  const two = f.twoSeries
  const at = (d: { content: number }) => plotOf(f, d.content)
  const pick = (d: { content: number }, key: string, hiddenBase: boolean, swapAt: number): Node => {
    const p = at(d)
    const series = f.series(p.w, p.h)
    const s = stretch(`${f.id}${key}s`, [p.w, p.h], series, f.name, { width: 'fill' })
    return { ...s, ...(f.how === 'rise' ? { motion: { trigger: 'load' as const, steps: [{ target: 'self' as const, from: { yPx: RISE_FROM }, to: { yPx: 0 }, durationMs: DRAW_MS.rise, ease: 'ease-out' as const }] } } : {}), style: { base: { ...(s.style!.base as Decl), ...(hiddenBase ? { hidden: true } : {}) }, ...(two ? { atWidth: [{ min: swapAt, decl: { hidden: !hiddenBase } }] } : {}) } }
  }
  const SWAP = Math.round((wide.content + phone.content) / 2)
  const series: Node[] = two ? [pick(phone, 'p', false, SWAP), pick(wide, 'w', true, SWAP)] : [pick(wide, 'w', false, 0)]
  const gridOf = (d: { content: number }, key: string, hiddenBase: boolean): Node => {
    const p = at(d)
    const lines = flat(grid, p.w, p.h)
    return { ...stretch(`${f.id}g${key}`, [p.w, p.h], lines, '', {}), style: { base: { width: 'fill', height: 'fill', ...(hiddenBase ? { hidden: true } : {}) }, atWidth: [{ min: f.grid5!, decl: { hidden: !hiddenBase } }] } }
  }
  const grids: Node[] = f.grid5 ? [gridOf(phone, '4', false), gridOf(wide, '5', true)] : []
  const cover: Node[] = f.how === 'wipe'
    ? [{ id: `${f.id}cv`, kind: 'box', name: 'Cover', slot: {}, style: { base: { position: 'absolute', inset: { left: px(0), top: px(0), right: px(0), bottom: px(0) }, bg: c('card') } }, motion: { trigger: 'load', steps: [{ target: 'self', from: { xPercent: 0 }, to: { xPercent: 100 }, durationMs: DRAW_MS.wipe, ease: 'ease-out' }] } }]
    : []
  const SW = Math.round((wide.content + phone.content) / 2)
  const plotBox = (id: string, name: string, children: Node[], extra: Decl = {}): Node => ({ id, kind: 'box', name, slot: {}, style: { base: { position: 'absolute', inset: edges(f.margin, slack(phone.content)), ...extra }, atWidth: [{ min: SW, decl: { inset: edges(f.margin, slack(wide.content)) } }] }, children })
  // 12 px labels, centred on their point or band: percent of the plot's width, pulled back by half their own
  const step = thinStep(f.labels, 190, f.mode)
  const n = f.labels.length
  const labels: Node = {
    id: `${f.id}lb`,
    kind: 'box',
    name: 'Axis labels',
    slot: {},
    style: { base: { position: 'absolute', inset: { left: px(f.margin.l), right: px(f.margin.r), bottom: px(-slack(phone.content)) }, height: px(30 + f.margin.b - LABEL_TOP) }, atWidth: [{ min: SW, decl: { inset: { left: px(f.margin.l), right: px(f.margin.r), bottom: px(-slack(wide.content)) } } }] },
    children: f.labels.flatMap((l, i): Node[] => (i % step ? [] : [{ id: `${f.id}l${i}`, kind: 'text', name: `Label ${l}`, slot: {}, props: { level: 'p', runs: [{ text: l }] }, style: { base: { position: 'absolute', inset: { left: pct(f.mode === 'points' ? (100 * i) / (n - 1) : (100 * (i + 0.5)) / n), top: px(0) }, move: { x: { n: -50, unit: '%' }, y: px(0) }, margin: 0, size: 12, lineHeight: 15 / 12, color: CHART_AXIS, nowrap: true } } }])),
  }
  const dots: Node[] = f.dotsOf
    ? [plotBox(`${f.id}dt`, 'Dots', f.dotsOf(at(wide).w, at(wide).h).filter((p): p is Extract<Prim, { t: 'circle' }> => p.t === 'circle').filter((_, __, all) => all.length <= 24).map((d, i) => ({ id: `${f.id}d${i}`, kind: 'box', name: 'Dot', slot: {}, style: { base: { position: 'absolute', inset: { left: pct((100 * d.cx) / at(wide).w), top: pct((100 * d.cy) / at(wide).h) }, margin: [-(d.r + d.sw / 2), 0, 0, -(d.r + d.sw / 2)], width: px(2 * d.r + d.sw), height: px(2 * d.r + d.sw), radius: d.r + d.sw / 2, bg: inkColour(d.fill) } } })))]
    : []
  const layer = plotBox(`${f.id}pl`, 'Series', [...series, ...cover], f.how === 'rise' ? { overflow: 'clip' } : {})
  return [{ id: `${f.id}ch`, kind: 'box', name: 'Chart', slot: {}, style: { base: { width: 'fill', aspect: 16 / 9, position: 'relative', overflow: 'clip' } }, children: [...(grids.length ? [plotBox(`${f.id}gr`, 'Grid', grids)] : []), layer, labels, ...dots, ...(f.over ? [plotBox(`${f.id}ov`, 'Overlay', f.over)] : [])] }]
}
/** The label's text box starts 11.52 px under the axis line: recharts' text is 14 px under it with a 0.71 em baseline shift, and the HTML line box puts the glyphs 1 px higher than the svg text box does; measured on the reference by the rows of ink (identical rows, 1 px apart). */
const LABEL_TOP = 11.52

/** The shape's name (core: `label`, at most 120 characters): what the chart is and its values as far as they fit. A person who needs every value opens the data table. */
export const describe = (title: string, names: string[], d: SeriesData): string => {
  const head = `${title}: `
  const body = d.labels.map((l, i) => `${l} ${d.values.map((v) => v[i]).join('/')}`).join(', ')
  const full = `${head}${names.join(' and ')} by ${d.labels[0]} to ${d.labels[d.labels.length - 1]}. ${body}`
  return full.length <= 120 ? full : `${full.slice(0, 119)}…`
}

/** The chart's data as a table in a `details`, closed and hidden until the `table` setting shows it: the way to read every value (a screen reader gets the table, a sighted reader opens it). */
const dataTable = (d: SeriesData, names: string[], hidden: boolean): Node => {
  const cell = (id: string, words: string, head = false): Node => ({ id, kind: 'table-cell', name: 'Cell', slot: {}, style: { base: { padding: [4, 8, 4, 8], ...(head ? { weight: 500 } : {}) } }, children: [text(`${id}t`, 'p', words, { margin: 0, size: 12, lineHeight: 16 / 12 })] })
  const row = (r: number, words: string[], head = false): Node => ({ id: `row${r}`, kind: 'table-row', name: 'Row', slot: {}, style: { base: { borderBottom: { width: 1, color: c('border') } } }, children: words.map((w, k) => cell(`r${r}c${k}`, w, head)) })
  return {
    id: 'datatable',
    kind: 'details',
    name: 'Data table',
    slot: {},
    props: { summary: 'Data', marker: 'none' },
    style: { base: { size: 12, lineHeight: 16 / 12, color: c('muted-foreground'), margin: [16, 0, 0, 0], ...(hidden ? { hidden: true } : {}) } },
    children: [{ id: 'tbl', kind: 'table', name: 'Table', slot: {}, props: { header: true }, style: { base: { width: 'fill', color: c('foreground') } }, children: [row(0, ['', ...names], true), ...d.labels.map((l, i) => row(i + 1, [l, ...d.values.map((v) => String(v[i]))]))] }],
  }
}
const tableSetting: Setting = { key: 'table', label: 'Data table', type: 'select', options: [{ label: 'Hide', value: '' }, { label: 'Show', value: 'show' }], actions: [{ do: 'show', nodes: ['datatable'] }] }

// ---- the data setting: "label,value[,value2]" lines, edited as text; a SettingFn rebuilds the shapes' marks from it.
export type ChartKind = 'area' | 'bar' | 'line' | 'pie' | 'radar' | 'radial' | 'tooltip'
/** A textarea setting reaches a settings function as runs (`{ text }` per line, `{ br: true }` between), not as the string. */
type Runs = ({ text: string } | { br: true })[]
const toRuns = (text: string): Runs => text.split('\n').flatMap((line, i) => [...(i ? [{ br: true as const }] : []), { text: line }])
const fromRuns = (v: unknown): string => (Array.isArray(v) ? (v as Runs).map((r) => ('br' in r ? '\n' : r.text)).join('') : String(v))
void toRuns
const parse = (text: string): { labels: string[]; values: number[][] } => {
  const rows = text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => l.split(',').map((s) => s.trim()))
  const n = Math.max(...rows.map((r) => r.length)) - 1
  return { labels: rows.map((r) => r[0]), values: Array.from({ length: n }, (_, k) => rows.map((r) => Number(r[k + 1]))) }
}
const serialise = (d: SeriesData): string => d.labels.map((l, i) => [l, ...d.values.map((v) => v[i])].join(',')).join('\n')

const AREA_MARGIN = { t: 0, r: 12, b: 0, l: 12 }
const BAR_MARGIN = { t: 5, r: 5, b: 5, l: 5 }

/** The shapes of a chart drawn from `d`, by kind (each id is the same whatever the data). */
function plots(kind: ChartKind, d: SeriesData, label: string): Node[] {
  const short: SeriesData = { labels: d.labels.map(slice3), values: d.values }
  const designs: Fluid['designs'] = [{ content: 398 }, { content: 292 }]
  switch (kind) {
    case 'area': return fluid({ id: 'plot', margin: AREA_MARGIN, mode: 'points', labels: short.labels, designs, twoSeries: false, series: (w, h) => flat((cc) => area(cc, short), w, h).filter(plotPrim), how: 'wipe', name: label, grid5: 320 })
    case 'line': return fluid({ id: 'plot', margin: AREA_MARGIN, mode: 'points', labels: short.labels, designs, twoSeries: false, series: (w, h) => flat((cc) => lineDots(cc, short), w, h).filter((p) => plotPrim(p) && p.t !== 'circle'), how: 'wipe', name: label, grid5: 320, dotsOf: (w, h) => flat((cc) => lineDots(cc, short), w, h).filter((p) => p.t === 'circle') })
    case 'bar': return fluid({ id: 'plot', margin: BAR_MARGIN, mode: 'bands', labels: short.labels, designs, twoSeries: true, series: (w, h) => flat((cc) => bars(cc, short), w, h).filter(plotPrim), how: 'rise', name: label, grid5: 338 })
    default: throw new Error(`chart kind ${kind}`)
  }
}
/** What goes in the stretched series shape: the paths (not the grid's lines, not the text: those are other layers) */
const plotPrim = (p: Prim): boolean => p.t === 'path'

/** The data the shapes were drawn from, kept as the text it was typed as in a hidden node (core's shape props hold no data, and a path cannot be read back into values). */
const dataNode = (d: SeriesData): Node => ({ id: 'data', kind: 'text', name: 'Data', slot: {}, props: { level: 'p', runs: [{ text: serialise(d) }] }, style: { base: { hidden: true } } }) // one run with the line breaks inside: a list of 2 x 90 runs is over core's limit
/** A block inserted into a page has every node id prefixed with its root's (`c1.content`): the nodes a setting makes are given the prefix too. */
const has = (n: Node, local: string) => n.id === local || n.id.endsWith(`.${local}`)
const content = (root: Node): Node => root.children!.find((n) => has(n, 'content'))!
const named = (root: Node, nodes: Node[]): Node[] => {
  const pre = root.id.includes('.') || root.id === 'root' ? '' : `${root.id}.`
  const walk = (n: Node): Node => ({ ...n, id: `${pre}${n.id}`, ...(n.children ? { children: n.children.map(walk) } : {}) })
  return nodes.map(walk)
}
const dataOf = (root: Node) => (content(root).children!.find((n) => has(n, 'data'))!.props as { runs: Runs }).runs
const NAMES: Record<string, string[]> = { area: ['Desktop'], line: ['Desktop'], bar: ['Desktop', 'Mobile'] }
const rebuild = (kind: ChartKind, root: Node, d: SeriesData, title: string): Node => {
  const was = content(root).children!.find((n) => has(n, 'datatable'))
  const hidden = was ? !!was.style?.base?.hidden : true
  content(root).children = named(root, [...plots(kind, d, describe(title, NAMES[kind], d)), dataNode(d), dataTable(d, NAMES[kind], hidden)])
  return root
}

const dataFn = (kind: ChartKind, readLabel: (root: Node) => string): SettingFn => ({
  read: dataOf,
  apply: (root, value) => rebuild(kind, root, parse(fromRuns(value)), readLabel(root)),
})
export const chartSettingFns = (): Record<string, SettingFn> => ({
  ...chartMoreSettingFns(),
  'shadcn.chart-area.data': dataFn('area', () => 'Area chart'),
  'shadcn.chart-bar.data': dataFn('bar', () => 'Bar chart'),
  'shadcn.chart-line.data': dataFn('line', () => 'Line chart'),
})

const textSettings = (id: string, table = false): Setting[] => [
  { key: 'title', label: 'Title', type: 'text', actions: [{ do: 'set', path: 'title.props.runs' }] },
  { key: 'description', label: 'Description', type: 'text', actions: [{ do: 'set', path: 'description.props.runs' }] },
  { key: 'data', label: 'Data (label,value per line)', type: 'textarea', fn: `${id}.data` },
  ...(table ? [tableSetting] : []),
]

const DESKTOP = [186, 305, 237, 73, 209, 214]
const MOBILE = [80, 200, 120, 190, 130, 140]
const monthData = (...v: number[][]): SeriesData => ({ labels: MONTHS, values: v })

function cartesianBlock(o: { id: string; kind: ChartKind; name: string; look: string; lookName: string; data: SeriesData; text: CardText; guide: string; label: string }): BlockDef {
  const tree = card(o.text, [...plots(o.kind, o.data, describe(o.label, NAMES[o.kind], o.data)), dataNode(o.data), dataTable(o.data, NAMES[o.kind], true)], { top: o.kind !== 'area' }) // area's footer rows are items-center; bar's and line's first row is not (its text sits at the top of the 16 px icon)
  return { id: o.id, version: 1, name: o.name, category: 'content', guide: o.guide, looks: [{ id: o.look, name: o.lookName, tree }], settings: textSettings(o.id, true) }
}

export const chartArea: BlockDef = cartesianBlock({
  id: 'shadcn.chart-area',
  kind: 'area',
  name: 'Area chart',
  look: 'default',
  lookName: 'Default',
  data: monthData(DESKTOP),
  text: { title: 'Area Chart', description: 'Showing total visitors for the last 6 months', line1: 'Trending up by 5.2% this month', line2: 'January - June 2024' },
  guide: "shadcn's chart-area-default: a natural area over six months in a card. The `data` setting (one `label,value` per line) redraws the shape (a settings function), at the two widths recharts lays it out at (a 398 and a 292 px content column). Hover tooltips are not drawn (gap chart-tooltip).",
  label: 'Area chart',
})

export const chartBar: BlockDef = cartesianBlock({
  id: 'shadcn.chart-bar',
  kind: 'bar',
  name: 'Bar chart',
  look: 'multiple',
  lookName: 'Multiple',
  data: monthData(DESKTOP, MOBILE),
  text: { title: 'Bar Chart - Multiple', description: 'January - June 2024', line1: 'Trending up by 5.2% this month', line2: 'Showing total visitors for the last 6 months' },
  guide: "shadcn's chart-bar-multiple: two bars per month in a card. The `data` setting (`label,desktop,mobile` per line) redraws the shape.",
  label: 'Bar chart',
})

export const chartLine: BlockDef = cartesianBlock({
  id: 'shadcn.chart-line',
  kind: 'line',
  name: 'Line chart',
  look: 'dots',
  lookName: 'Dots',
  data: monthData(DESKTOP),
  text: { title: 'Line Chart - Dots', description: 'January - June 2024', line1: 'Trending up by 5.2% this month', line2: 'Showing total visitors for the last 6 months' },
  guide: "shadcn's chart-line-dots: a natural line with a dot per month in a card. The `data` setting redraws the shape.",
  label: 'Line chart',
})


// ---- round charts: one 250 px square shape (`aspect-square max-h-[250px]`, centred in the card) whatever the card's width.
const BROWSERS = ['chrome', 'safari', 'firefox', 'edge', 'other']
const round = (id: string, prims: Prim[], label: string): Node => shape(id, [250, 250], prims, label, { width: px(250), height: px(250) })
const roundFooter = (t: CardText) => ({ ...t })

/** `dominant-baseline: middle` puts the baseline half an x-height under y; SF's x-height is 0.52 em (tuned on the reference, not read from the font: `shortcut`, other fonts differ by a pixel). */
const middle = (size: number) => 0.26 * size

const pieTexts = (total: number): SceneMark[] => [
  { label: total.toLocaleString('en-US'), at: [125, 125 + middle(30)], anchor: 'middle', size: 30, weight: 700, fill: c('foreground') },
  { label: 'Visitors', at: [125, 149 + middle(12)], anchor: 'middle', size: 12, fill: c('muted-foreground') },
]
const short120 = (t: string) => (t.length <= 120 ? t : `${t.slice(0, 119)}…`)
/** A ring that sweeps in, with no script (tier 1, two CSS animations): the finished ring is drawn as it is (exact fills), and two half-disc covers in the card's colour hide it and turn away counter-clockwise from east, as recharts' sweep runs. Cover A (the upper half-disc, in a box that clips to the upper half) turns 180 degrees, uncovering the upper half from east to west; then cover B (the lower half-disc, in a box that clips to the lower half) does, uncovering the lower half. Each cover is clipped to its own half so that, turning, it never covers what the other has uncovered. A turn is linear, 750 ms each: core has one curve per step, so the sweep runs at one speed where recharts' `ease` starts fast (and its sectors grow together where this wipes them in turn): a look-alike, not the same motion; the 1.5 s is. */
const sweep = (ring: Node, over: Node[] = []): Node => {
  const half = (id: string, north: boolean): Node => ({
    id: `${id}c`,
    kind: 'box',
    name: north ? 'Upper cover clip' : 'Lower cover clip',
    slot: {},
    style: { base: { position: 'absolute', inset: { left: px(0), top: px(north ? 0 : 125) }, width: px(250), height: px(125), overflow: 'clip' } },
    children: [
      {
        id: `${id}t`,
        kind: 'box',
        name: north ? 'Upper cover' : 'Lower cover',
        slot: {},
        style: { base: { position: 'absolute', inset: { left: px(0), top: px(north ? 0 : -125) }, width: px(250), height: px(250) } },
        motion: { trigger: 'load', steps: [{ target: 'self', from: { rotateDeg: 0 }, to: { rotateDeg: -180 }, durationMs: 750, ...(north ? {} : { delayMs: 750 }), ease: 'linear' }] },
        children: [{ id: `${id}s`, kind: 'shape', name: 'Cover', slot: {}, props: { geometry: { type: 'path', d: north ? 'M0,125A125,125,0,0,1,250,125Z' : 'M250,125A125,125,0,0,1,0,125Z', view: [250, 250] }, fill: c('card') }, style: { base: { width: px(250), height: px(250) } } }],
      },
    ],
  })
  return {
    id: 'plot',
    kind: 'box',
    name: 'Round chart',
    slot: {},
    style: { base: { width: px(250), height: px(250), position: 'relative' } },
    children: [{ id: 'disc', kind: 'box', name: 'Disc', slot: {}, style: { base: { position: 'absolute', inset: { left: px(0), top: px(0) }, width: px(250), height: px(250), radius: 125, overflow: 'clip' } }, children: [{ ...ring, style: { base: { width: px(250), height: px(250) } } }, half('n', true), half('s', false)] }, ...over],
  }
}
const pieShape = (values: number[], names: string[] = BROWSERS): Node => {
  const ring = shape('ring', [250, 250], donut(250, values), short120(`Donut chart of visitors by browser: ${values.map((v, i) => `${names[i] ?? i + 1} ${v}`).join(', ')}`), { width: px(250), height: px(250) })
  const texts = shape('text', [250, 250], [], '', { position: 'absolute', inset: { left: px(0), top: px(0) }, width: px(250), height: px(250) })
  ;(texts.props as { marks: SceneMark[] }).marks = pieTexts(values.reduce((a, b) => a + b, 0))
  return sweep(ring, [texts])
}
const PIE = [275, 200, 287, 173, 190]
const pieData = (values: number[]): string => values.map((v, i) => `${BROWSERS[i] ?? `item${i + 1}`},${v}`).join('\n')
const pieFn: SettingFn = {
  read: dataOf,
  apply: (root, value) => {
    const d = parse(fromRuns(value))
    content(root).children = named(root, [pieShape(d.values[0], d.labels), dataNode({ labels: d.labels, values: d.values })])
    return root
  },
}
export const chartPie: BlockDef = {
  id: 'shadcn.chart-pie',
  version: 1,
  name: 'Pie chart',
  category: 'content',
  guide: "shadcn's chart-pie-donut-text: a donut of five browsers with the total in its middle, in a card. The `data` setting (`label,value` per line, up to 5 colours) redraws the sectors and the total.",
  looks: [{ id: 'donut-text', name: 'Donut with text', tree: card({ title: 'Pie Chart - Donut with Text', description: 'January - June 2024', line1: 'Trending up by 5.2% this month', line2: 'Showing total visitors for the last 6 months' }, [pieShape(PIE), dataNode({ labels: BROWSERS, values: [PIE] })], { centred: true }) }],
  settings: textSettings('shadcn.chart-pie'),
}

const RADAR = [186, 305, 237, 273, 209, 214]
const radarShape = (d: SeriesData): Node => round('plot', radar(250, { labels: d.labels, values: d.values[0] }), short120(`Radar chart of visitors by month: ${d.labels.map((l, i) => `${l} ${d.values[0][i]}`).join(', ')}`))
export const chartRadar: BlockDef = {
  id: 'shadcn.chart-radar',
  version: 1,
  name: 'Radar chart',
  category: 'content',
  guide: "shadcn's chart-radar-default: a six-axis radar polygon in a card. The `data` setting redraws it.",
  looks: [{ id: 'default', name: 'Default', tree: card({ title: 'Radar Chart', description: 'Showing total visitors for the last 6 months', line1: 'Trending up by 5.2% this month', line2: 'January - June 2024' }, [radarShape(monthData(RADAR)), dataNode(monthData(RADAR))], { centred: true, headPad: 16 }) }],
  settings: textSettings('shadcn.chart-radar'),
}

const RADIAL = [275, 200, 187, 173, 90]
const radialShape = (d: SeriesData): Node => {
  const v = d.values[0]
  // the tracks and bars are the ring that is wiped in (a bar's edge antialiases over its track, as recharts'); what is left of each track (from the bar's end on) is drawn above the covers, so the tracks are there from the start
  const ring = shape('ring', [250, 250], radial(250, v), short120(`Radial chart of visitors by browser: ${v.map((x, i) => `${d.labels[i] ?? i + 1} ${x}`).join(', ')}`), { width: px(250), height: px(250) })
  const rest = shape('rest', [250, 250], radialRest(250, v), '', { position: 'absolute', inset: { left: px(0), top: px(0) }, width: px(250), height: px(250) })
  return sweep(ring, [rest])
}
export const chartRadial: BlockDef = {
  id: 'shadcn.chart-radial',
  version: 1,
  name: 'Radial chart',
  category: 'content',
  guide: "shadcn's chart-radial-simple: five concentric radial bars in a card. The `data` setting redraws them.",
  looks: [{ id: 'simple', name: 'Simple', tree: card({ title: 'Radial Chart', description: 'January - June 2024', line1: 'Trending up by 5.2% this month', line2: 'Showing total visitors for the last 6 months' }, [radialShape({ labels: BROWSERS, values: [RADIAL] }), dataNode({ labels: BROWSERS, values: [RADIAL] })], { centred: true }) }],
  settings: textSettings('shadcn.chart-radial'),
}

const roundFn = (build: (d: SeriesData) => Node): SettingFn => ({
  read: dataOf,
  apply: (root, value) => {
    const d = parse(fromRuns(value))
    content(root).children = named(root, [build(d), dataNode(d)])
    return root
  },
})

// ---- tooltip: the default tooltip (chart-tooltip-default): stacked bars, the tooltip open on Tuesday (`defaultIndex={1}`).
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'] // the site's own labels: new Date("2024-07-15").toLocaleDateString("en-US", { weekday: "short" }) in a browser west of UTC (the date is UTC midnight)
const RUNNING = [450, 380, 520, 140, 600, 480]
const SWIMMING = [300, 420, 120, 550, 350, 400]
const stackedPlots = (over: Node[]): Node[] => {
  const d: SeriesData = { labels: DAYS, values: [RUNNING, SWIMMING] }
  return fluid({ id: 'plot', margin: BAR_MARGIN, mode: 'bands', labels: DAYS, designs: [{ content: 398 }, { content: 292 }], twoSeries: true, series: (w, h) => flat((cc) => bars(cc, d, { stacked: true, grid: false }), w, h).filter(plotPrim), how: 'rise', name: short120('Stacked bar chart of running and swimming minutes by day: Sun 450 and 300, Mon 380 and 420, Tue 520 and 120, Wed 140 and 550, Thu 600 and 350, Fri 480 and 400'), over })
}
/** The tooltip as HTML: ChartTooltipContent's `grid min-w-[8rem] gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl`. */
const tipRow = (id: string, colour: Color, label: string, value: string): Node => ({
  id,
  kind: 'row',
  name: 'Row',
  slot: {},
  style: { base: { width: 'fill', gap: 8, align: 'center' }, phone: { direction: 'row' } },
  children: [
    { id: `${id}sw`, kind: 'box', name: 'Swatch', slot: {}, style: { base: { width: px(10), height: px(10), radius: 2, bg: colour } } },
    {
      id: `${id}v`,
      kind: 'row',
      name: 'Value',
      slot: {},
      style: { base: { width: 'fill', justify: 'between', align: 'center', gap: 8 }, phone: { direction: 'row' } },
      children: [text(`${id}l`, 'p', label, { size: 12, lineHeight: 1, color: c('muted-foreground'), margin: 0 }), text(`${id}n`, 'p', value, { size: 12, lineHeight: 1, weight: 500, font: 'sys:mono', color: c('foreground'), margin: 0 })],
    },
  ],
})
/** recharts puts the tooltip 10 px right of the active band's centre (the second of six: a quarter of the plot) and 58.5 px above the plot's middle (read at two widths: 38.5 and 8.5 in plots 184 and 124 px high). */
const tooltip = (title: string, rows: [Color, string, string][]): Node => ({
  id: 'tip',
  kind: 'column',
  name: 'Tooltip',
  slot: {},
  style: {
    base: {
      position: 'absolute',
      inset: { left: pct(25), top: pct(50) },
      margin: [-58.5, 0, 0, 10],
      z: 10,
      width: 'fit',
      minWidth: px(128),
      padding: [6, 10, 6, 10],
      gap: 6,
      radius: 10,
      border: { width: 1, color: { style: 'shadcn-border', alpha: 0.5 } },
      bg: c('background'),
      shadow: [{ x: 0, y: 20, blur: 25, spread: -5, color: '#0000001a' }, { x: 0, y: 8, blur: 10, spread: -6, color: '#0000001a' }],
    },
  },
  children: [text('tiptitle', 'p', title, { size: 12, lineHeight: 16 / 12, weight: 500, margin: 0 }), { id: 'tiprows', kind: 'column', name: 'Rows', slot: {}, style: { base: { gap: 6, width: 'fill' } }, children: rows.map((r, i) => tipRow(`tr${i + 1}`, r[0], r[1], r[2])) }],
})
export const chartTooltip: BlockDef = {
  id: 'shadcn.chart-tooltip',
  version: 1,
  name: 'Chart tooltip',
  category: 'content',
  guide: "shadcn's chart-tooltip-default: stacked bars with ChartTooltipContent open on the second day (`defaultIndex`). The tooltip is part of the picture; it does not follow the pointer (gap chart-tooltip).",
  looks: [
    {
      id: 'default',
      name: 'Default',
      tree: card({ title: 'Tooltip - Default', description: 'Default tooltip with ChartTooltipContent.' }, stackedPlots([tooltip('2024-07-16', [[CHART[0], 'Running', '380'], [CHART[1], 'Swimming', '420']])])),
    },
  ],
  settings: [
    { key: 'title', label: 'Title', type: 'text', actions: [{ do: 'set', path: 'title.props.runs' }] },
    { key: 'description', label: 'Description', type: 'text', actions: [{ do: 'set', path: 'description.props.runs' }] },
  ],
}

export const chartMoreSettingFns = (): Record<string, SettingFn> => ({
  'shadcn.chart-pie.data': pieFn,
  'shadcn.chart-radar.data': roundFn(radarShape),
  'shadcn.chart-radial.data': roundFn(radialShape),
})
void pieData
void roundFooter
