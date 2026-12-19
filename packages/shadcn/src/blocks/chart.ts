import type { BlockDef, Color, Decl, Node, SceneMark, Setting, SettingFn } from '@culmjs/core'
import { c, CHART_AXIS, CHART_COLOURS, CHART_GREY } from '../palette.ts'
import { cardValues } from '../styles/card.ts'
import { area, bars, donutArcs, lineDots, radar, radial, radialArcs, type Arc, type Cartesian, type Ink, type Prim, type SeriesData } from './chart-geometry.ts'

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

const WIDE = { w: 398, h: 224 }
const PHONE = { w: 292, h: 164 }
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June']
const slice3 = (s: string) => s.slice(0, 3)

/** How a cartesian chart draws itself in: recharts clips an area and a line left to right (a clip rect growing over 1.5 s) and grows bars from the axis (about 0.4 s); here a card-coloured cover wipes off to the right (tier 1: a CSS animation, no script), and the bars rise from under the axis inside a clip. `ease-out` is core's curve (cubic-bezier(.333,.667,.667,1)): recharts' is CSS `ease` (.25,.1,.25,1), see task-w3-charts-pilot.md. */
export type Draw = 'wipe' | 'rise' | 'none'
const DRAW_MS = { wipe: 1500, rise: 400, none: 0 }

/** A cartesian chart in its two widths: the 292 shape is shown below a 398 px content column. The axes and grid (lines and text) are one shape that stays still; the series (paths and dots) are another, above it, that draws in. */
function twoWidths(id: string, draw: (c: Cartesian) => Prim[], margin: Cartesian['margin'], label: string, how: Draw = 'none'): Node[] {
  const still = (p: Prim) => p.t === 'line' || p.t === 'text'
  // recharts' container is `aspect-video` (w x 9/16, 223.875 at 398) and its svg is the rounded height (224) overflowing it: the wrapper has the container's height, the shape the svg's
  const variant = (key: 'phone' | 'wide', s: { w: number; h: number }, box: number): Node => {
    const prims = draw({ w: s.w, h: s.h, margin })
    const plotBottom = s.h - margin.b - 30
    const layer = how === 'none'
    const axes = prims.filter(still)
    const series = prims.filter((p) => !still(p))
    const children: Node[] = layer
      ? [shape(`${id}${key}s`, [s.w, s.h], prims, label, { height: px(s.h) })]
      : [
          shape(`${id}${key}a`, [s.w, s.h], axes, '', { height: px(s.h) }), // the axes are decorative: the series shape names the chart
          {
            id: `${id}${key}l`,
            kind: 'box',
            name: 'Series',
            slot: {},
            // the clip: the whole svg for a wipe, down to the axis for rising bars (a bar sliding up from under it is cut there, as recharts' grows from it)
            style: { base: { position: 'absolute', inset: { left: px(0), top: px(0) }, width: px(s.w), height: px(how === 'rise' ? plotBottom : s.h), overflow: 'clip' } },
            children: [
              {
                ...shape(`${id}${key}s`, [s.w, s.h], series, label, { height: px(s.h) }),
                ...(how === 'rise' ? { motion: { trigger: 'load' as const, steps: [{ target: 'self' as const, from: { yPx: plotBottom }, to: { yPx: 0 }, durationMs: DRAW_MS.rise, ease: 'ease-out' as const }] } } : {}),
              },
              ...(how === 'wipe'
                ? [{
                    id: `${id}${key}c`,
                    kind: 'box' as const,
                    name: 'Cover',
                    slot: {},
                    style: { base: { position: 'absolute' as const, inset: { left: px(margin.l), top: px(margin.t) }, width: px(s.w - margin.l - margin.r), height: px(plotBottom - margin.t), bg: c('card') } },
                    motion: { trigger: 'load' as const, steps: [{ target: 'self' as const, from: { xPercent: 0 }, to: { xPercent: 100 }, durationMs: DRAW_MS.wipe, ease: 'ease-out' as const }] },
                  }]
                : []),
            ],
          },
        ]
    return {
      id: `${id}${key}`,
      kind: 'box', // a box, not a column: a flex column would shrink the 224 px svg to its 223.875 px parent
      name: key === 'wide' ? 'Wide chart' : 'Narrow chart',
      slot: {},
      style: { base: { width: 'fill', height: px(box), position: 'relative', ...(key === 'wide' ? { hidden: true } : {}) }, atWidth: [{ min: WIDE.w, decl: { hidden: key === 'phone' } }] },
      children,
    }
  }
  return [variant('phone', PHONE, (PHONE.w * 9) / 16), variant('wide', WIDE, (WIDE.w * 9) / 16)]
}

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
  switch (kind) {
    case 'area': return twoWidths('plot', (cc) => area(cc, short), AREA_MARGIN, label, 'wipe')
    case 'line': return twoWidths('plot', (cc) => lineDots(cc, short), AREA_MARGIN, label, 'wipe')
    case 'bar': return twoWidths('plot', (cc) => bars(cc, short), BAR_MARGIN, label, 'rise')
    default: throw new Error(`chart kind ${kind}`)
  }
}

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
/** Rings that sweep in: each arc is its own stroked `path` shape (a motion can draw only a path shape of its own), in a box that draws it (`draw` 0 to 1 over 1.5 s) and, for a donut, inside a box that turns it from its start angle back to 0 over the same 1.5 s. That is recharts' sweep exactly: at progress p the sector is drawn from p x a0 to p x a1. Two boxes because a motion's steps run one after the other and a `rotateDeg` on a path turns it about the svg's corner; two boxes are two motions, and they run together. The motion runs on core's script (tier 2: a `draw` is never CSS alone). */
const ring = (arcs: Arc[], rotate: boolean): Node[] => {
  const full = { position: 'absolute' as const, inset: { left: px(0), top: px(0) }, width: px(250), height: px(250) }
  return arcs.map((a, i) => {
    const draw: Node = {
      id: `d${i}`,
      kind: 'box',
      name: 'Sector',
      slot: {},
      style: { base: { ...(rotate ? { position: 'relative' as const } : full), width: px(250), height: px(250) } },
      motion: { trigger: 'load', steps: [{ target: { id: `a${i}`, part: 'path' }, from: { draw: 0 }, to: { draw: 1 }, durationMs: 1500, ease: 'ease-out' }] },
      children: [{ id: `a${i}`, kind: 'shape', name: 'Arc', slot: {}, props: { geometry: { type: 'path', d: a.d, view: [250, 250] }, fill: 'none', stroke: { color: CHART[a.series], width: a.width } }, style: { base: { width: px(250), height: px(250) } } }], // no label: the arcs are decorative, the chart is named once
    }
    return rotate
      ? { id: `r${i}`, kind: 'box', name: 'Turn', slot: {}, style: { base: full }, motion: { trigger: 'load', steps: [{ target: 'self', from: { rotateDeg: Math.min(360, a.start) }, to: { rotateDeg: 0 }, durationMs: 1500, ease: 'ease-out' }] }, children: [draw] }
      : draw
  })
}
const short120 = (t: string) => (t.length <= 120 ? t : `${t.slice(0, 119)}…`)
const pieShape = (values: number[], names: string[] = BROWSERS): Node => {
  const texts = shape('text', [250, 250], [], short120(`Donut chart of visitors by browser: ${values.map((v, i) => `${names[i] ?? i + 1} ${v}`).join(', ')}`), { position: 'absolute', inset: { left: px(0), top: px(0) }, width: px(250), height: px(250) })
  ;(texts.props as { marks: SceneMark[] }).marks = pieTexts(values.reduce((a, b) => a + b, 0))
  return { id: 'plot', kind: 'box', name: 'Donut chart', slot: {}, style: { base: { width: px(250), height: px(250), position: 'relative' } }, children: [...ring(donutArcs(250, values), true), texts] }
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
  const tracks = shape('tracks', [250, 250], radial(250, d.values[0]).slice(0, d.values[0].length), short120(`Radial chart of visitors by browser: ${d.values[0].map((v, i) => `${d.labels[i] ?? i + 1} ${v}`).join(', ')}`), { width: px(250), height: px(250) })
  return { id: 'plot', kind: 'box', name: 'Radial chart', slot: {}, style: { base: { width: px(250), height: px(250), position: 'relative' } }, children: [tracks, ...ring(radialArcs(250, d.values[0]), false)] }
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
const stackedPlots = (): Node[] => {
  const d: SeriesData = { labels: DAYS, values: [RUNNING, SWIMMING] }
  return twoWidths('plot', (cc) => bars(cc, d, { stacked: true, grid: false }), BAR_MARGIN, short120('Stacked bar chart of running and swimming minutes by day: Sun 450 and 300, Mon 380 and 420, Tue 520 and 120, Wed 140 and 550, Thu 600 and 350, Fri 480 and 400'), 'rise')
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
const tooltip = (key: 'phone' | 'wide', at: { x: number; y: number }, title: string, rows: [Color, string, string][]): Node => ({
  id: `tip${key}`,
  kind: 'column',
  name: 'Tooltip',
  slot: {},
  style: {
    base: {
      position: 'absolute',
      inset: { left: px(0), top: px(0) },
      move: { x: px(at.x), y: px(at.y) }, // recharts places the wrapper with transform: translate(x, y): a fractional y stays fractional
      ...(key === 'wide' ? { hidden: true } : {}),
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
    atWidth: [{ min: WIDE.w, decl: { hidden: key === 'phone' } }],
  },
  children: [text(`${key}title`, 'p', title, { size: 12, lineHeight: 16 / 12, weight: 500, margin: 0 }), { id: `${key}rows`, kind: 'column', name: 'Rows', slot: {}, style: { base: { gap: 6, width: 'fill' } }, children: rows.map((r, i) => tipRow(`${key}r${i + 1}`, r[0], r[1], r[2])) }],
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
      tree: card({ title: 'Tooltip - Default', description: 'Default tooltip with ChartTooltipContent.' }, [...stackedPlots(), tooltip('phone', { x: 85.5, y: 8.5 }, '2024-07-16', [[CHART[0], 'Running', '380'], [CHART[1], 'Swimming', '420']]), tooltip('wide', { x: 112, y: 38.5 }, '2024-07-16', [[CHART[0], 'Running', '380'], [CHART[1], 'Swimming', '420']])]),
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
