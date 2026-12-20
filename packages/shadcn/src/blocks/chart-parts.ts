import type { Color, Decl, Node, SceneMark, Setting } from '@culmjs/core'
import { c, CHART_AXIS, CHART_GREY } from '../palette.ts'
import { cardValues } from '../styles/card.ts'
import type { Ink, Prim } from './chart-geometry.ts'
import type { ChartData } from './chart-data.ts'

// shadcn charts (new-york-v4/charts/*.tsx + ui/chart.tsx at c666d3cf): recharts drawn at build and edit time. The geometry is chart-geometry.ts (checked number by number against the svg the live site draws); this file is the card, the shape marks and the `data` setting that re-runs the geometry (a SettingFn: the block's shape is computed from the data, not stored as a picture).
// Pilot (task-w3-charts-pilot.md). Colours: the five chart colours are palette-less here (the palette is full and is not changed by the pilot): the site's own blue ramp as hex, which is the same in light and dark on the site. `CHART` is what themes.ts's chart-1..5 become when the palette holds them (SOURCE.md gap theme-chart-sidebar).

/** The palette's chart-1..5 (`shadcn-chart-1`..`5`): each Look's own, so a chart follows the Look (the site's blue ramp is the blue Look's). */
export const CHART: readonly Color[] = [1, 2, 3, 4, 5].map((i) => c(`chart-${i}`))

export const px = (n: number) => ({ n, unit: 'px' as const })

/** What each ink is painted with. `border/50` is Tailwind's `stroke-border/50`; the radar's labels keep recharts' own `#808080`. */
export const inkColour = (i: Ink): Color => {
  if (typeof i === 'object') return CHART[i.series % CHART.length] // a sixth series takes the first colour again (recharts' config does the same when the author has no sixth)
  return { grid: { style: 'shadcn-border', alpha: 0.5 }, border: c('border'), axis: CHART_AXIS, // the site draws the axis labels #666 in light and dark: ui/chart.tsx's `[&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground` finds no text (recharts 3 puts the labels outside the tick group), so recharts' own attribute stays (read live, computed fill rgb(102, 102, 102) in both schemes)
    grey: CHART_GREY, track: c('muted'), foreground: c('foreground'), 'muted-foreground': c('muted-foreground') }[i] as Color
}

/** The primitives as the marks of one scene shape. A shape holds 64 marks and a path 8,000 characters: consecutive paths of one ink (the bars of a series) are joined into one mark, and the dots of a line into one path of circles, cut at 7,900 characters. A text mark's `at` is its baseline: recharts' `dy 0.71em` is already in y. */
/** A fill: the ink, or (`gradient`) recharts' `linearGradient` of the demos: the ink from 0.8 at 5% to 0.1 at 95% of the shape, top to bottom. */
const paint = (p: { fill: Ink; gradient?: boolean }) => (p.gradient ? { angle: 180, stops: [{ color: inkColour(p.fill), at: 5, alpha: 0.8 }, { color: inkColour(p.fill), at: 95, alpha: 0.1 }] } : inkColour(p.fill))
export function marks(prims: Prim[]): SceneMark[] {
  const out: SceneMark[] = []
  const key = (p: Prim) => (p.t === 'path' && !p.stroke ? JSON.stringify([p.fill, p.fillOpacity, p.gradient]) : p.t === 'circle' ? JSON.stringify(['c', p.fill, p.stroke, p.sw]) : undefined)
  let run: { k: string; d: string; prim: Prim } | undefined
  const flush = () => {
    if (!run) return
    const p = run.prim
    out.push(p.t === 'circle'
      ? { path: run.d, fill: inkColour(p.fill), stroke: { color: inkColour(p.stroke), width: p.sw } }
      : { path: run.d, fill: (p as { fill?: Ink }).fill ? paint(p as { fill: Ink; gradient?: boolean }) : 'none', ...((p as { fillOpacity?: number }).fillOpacity !== undefined ? { opacity: (p as { fillOpacity: number }).fillOpacity } : {}) })
    run = undefined
  }
  const circle = (p: Extract<Prim, { t: 'circle' }>) => `M${+(p.cx - p.r).toFixed(4)},${p.cy}a${p.r},${p.r},0,1,0,${p.r * 2},0a${p.r},${p.r},0,1,0,${-p.r * 2},0Z`
  for (const p of prims) {
    const k = key(p)
    if (k !== undefined) {
      const d = p.t === 'circle' ? circle(p) : (p as { d: string }).d
      if (run && run.k === k && run.d.length + d.length < 7900) run.d += d
      else { flush(); run = { k, d, prim: p } }
      continue
    }
    flush()
    if (p.t === 'line') out.push({ line: [p.x1, p.y1, p.x2, p.y2], stroke: { color: inkColour(p.ink), width: 1 } })
    else if (p.t === 'text') out.push({ label: p.s, at: [p.x, p.y], anchor: p.anchor, size: p.size, fill: inkColour(p.ink), ...(p.weight ? { weight: p.weight } : {}) })
    else if (p.t === 'path') out.push({ path: p.d, fill: p.fill ? paint(p as { fill: Ink; gradient?: boolean }) : 'none', ...(p.stroke ? { stroke: { color: inkColour(p.stroke), width: p.sw ?? 1, ...(p.dash ? { dash: [p.dash, p.dash] as [number, number] } : {}) } } : {}), ...(p.fillOpacity !== undefined ? { opacity: p.fillOpacity } : {}) })
  }
  flush()
  return out
}

export const text = (id: string, level: string, words: string, base: Record<string, unknown>): Node => ({ id, kind: 'text', name: id[0].toUpperCase() + id.slice(1), slot: {}, props: { level, runs: [{ text: words }] }, style: { base } })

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
export const trending: Node = {
  id: 'trend',
  kind: 'shape',
  name: 'Trending up',
  slot: {},
  props: { geometry: { type: 'scene', view: [24, 24] }, marks: [{ path: TRENDING, fill: c('foreground') }], label: 'Trending up' },
  style: { base: { width: px(16), height: px(16) } },
}

export type CardText = { title: string; description: string; line1: string; line2: string }

/** The New York card around a chart: CardHeader, CardContent, CardFooter, as card.ts draws them (the card's 24 px padding and gap; `items-start` footer rows of text-sm). `content` is the chart's own node(s). */
export function card(t: CardText | Pick<CardText, 'title' | 'description'>, content: Node[], o: { centred?: boolean; top?: boolean; headPad?: number; footPad?: number } = {}): Node {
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
    style: { base: { gap: 8, ...(o.footPad ? { padding: [o.footPad, 0, 0, 0] as [number, number, number, number] } : {}), ...(o.centred ? { align: 'center' as const } : {}) } },
    children: [line('l1', (t as CardText).line1, false, true), line('l2', (t as CardText).line2, true, false)],
  }
  return {
    id: 'root',
    kind: 'column',
    name: 'Chart card',
    slot: {},
    style: { base: { padding: v.pad, gap: v.gap, radius: v.radius, border: { width: 1, color: c('border') }, bg: c('card'), color: c('card-foreground'), shadow: { style: 'shadcn-shadow-sm' } } },
    // CardContent is not a node of its own (one level less: a chart stays inside core's 12 levels of nesting in a page): the chart, the data and the table are the card's children, between the header and the footer
    children: [head, ...content, ...('line1' in t ? [foot] : [])],
  }
}

/** One chart shape. The two widths of a cartesian chart are two shapes; `atWidth` of the content column shows the one that fits (recharts re-lays out on resize, a shape cannot). */
export const shape = (id: string, view: [number, number], prims: Prim[], label: string, extra: Decl = {}): Node => ({
  id,
  kind: 'shape',
  name: 'Chart',
  slot: {},
  props: { geometry: { type: 'scene', view }, marks: marks(prims), ...(label ? { label } : {}) }, // no label: core marks the svg aria-hidden
  style: { base: { width: 'fill', ...extra } },
})


export const pct = (n: number) => ({ n: +n.toFixed(3), unit: '%' as const })
export const short120 = (t: string) => (t.length <= 120 ? t : `${t.slice(0, 119)}…`)

/** A block inserted into a page has every node id prefixed with its root's (`c1.head`): the nodes a setting makes are given the prefix too. */
export const has = (n: Node, local: string) => n.id === local || n.id.endsWith(`.${local}`)
/** What a settings function rebuilds: the card's children but its header and its footer. */
export const body = (root: Node): Node[] => root.children!.filter((n) => !has(n, 'head') && !has(n, 'foot'))
export const frame = (root: Node): { head: Node[]; foot: Node[] } => ({ head: root.children!.filter((n) => has(n, 'head')), foot: root.children!.filter((n) => has(n, 'foot')) })
export const named = (root: Node, nodes: Node[]): Node[] => {
  const pre = root.id.includes('.') || root.id === 'root' ? '' : `${root.id}.`
  const walk = (n: Node): Node => ({ ...n, id: `${pre}${n.id}`, ...(n.children ? { children: n.children.map(walk) } : {}) })
  return nodes.map(walk)
}

/** A textarea setting reaches a settings function as runs (`{ text }` per line, `{ br: true }` between), not as the string. */
export type Runs = ({ text: string } | { br: true })[]
export const fromRuns = (v: unknown): string => (Array.isArray(v) ? (v as Runs).map((r) => ('br' in r ? '\n' : r.text)).join('') : String(v))
/** The data the shapes were drawn from, kept as the text that was understood in a hidden node (core's shape props hold no data, and a path cannot be read back into values). One run with the line breaks inside: a list of 2 x 90 runs is over core's limit. */
export const dataNode = (text: string): Node => ({ id: 'data', kind: 'text', name: 'Data', slot: {}, props: { level: 'p', runs: [{ text }] }, style: { base: { hidden: true } } })
export const dataOf = (root: Node): Runs => (body(root).find((n) => has(n, 'data'))!.props as { runs: Runs }).runs

/** The shape's name (core: `label`, at most 120 characters): what the chart is, then as much of its data as fits. The axis labels are drawn as text and read again after it: `ariaHide` is not in core, so the name is short and the table (below) is the way to every value. */
export const describe = (title: string, names: string[], d: ChartData): string => {
  const body = d.labels.map((l, i) => `${l} ${d.values.map((v) => v[i]).join('/')}`).join(', ')
  return short120(`${title}: ${names.slice(0, d.values.length).join(' and ')}. ${body}`)
}

/** The chart's data as a table in a `details`, hidden until the `table` setting shows it: the way to every value (a screen reader gets the table, a sighted reader opens it). Every type with data has one. */
export const dataTable = (d: ChartData, names: string[], hidden: boolean): Node => {
  // the cells carry their text (size, padding, weight on the cell, the text inside has none of its own): one css class a kind, not two
  const cell = (id: string, words: string, head = false): Node => ({ id, kind: 'table-cell', name: 'Cell', slot: {}, style: { base: { padding: [4, 8, 4, 8], size: 12, lineHeight: 16 / 12, ...(head ? { weight: 500 } : {}) } }, children: [text(`${id}t`, 'p', words, { margin: 0 })] })
  const row = (r: number, words: string[], head = false): Node => ({ id: `row${r}`, kind: 'table-row', name: 'Row', slot: {}, style: { base: { borderBottom: { width: 1, color: c('border') } } }, children: words.map((w, k) => cell(`r${r}c${k}`, w, head)) })
  const series = d.values.map((_, k) => names[k] ?? `Series ${k + 1}`)
  // a table in a box, not a `details` (the summary's marker css is 0.4 KB a page, and a table that is hidden is no more reachable inside a closed disclosure); the box is what is hidden (a hidden `table` element is shown again by the phone's rules)
  return { id: 'datatable', kind: 'box', name: 'Data table', slot: {}, style: { base: { ...(hidden ? { hidden: true } : {}) } }, children: [{ id: 'tbl', kind: 'table', name: 'Table', slot: {}, props: { header: true }, style: { base: { width: 'fill', color: c('foreground') } }, children: [row(0, ['', ...series], true), ...d.labels.map((l, i) => row(i + 1, [l, ...d.values.map((v) => String(v[i]))]))] }] }
}
export const tableSetting: Setting = { key: 'table', label: 'Data table', type: 'select', options: [{ label: 'Hide', value: '' }, { label: 'Show', value: 'show' }], actions: [{ do: 'show', nodes: ['datatable'] }] }

/** recharts' legend (ui/chart.tsx `ChartLegendContent`): a wrapper 5 px in from the chart's edges at its bottom (the wrapper is `bottom: 5px; left: 5px; width: chart - 10`), a `flex items-center justify-center pt-3` row of the items, each a 8 px dot (radius 2) and the name 12 px, 6 px apart; `basis` is the demos' `*:basis-1/4` (a percent of the row), `lift` their `-translate-y-2`, `gap` their `gap-2`. */
export function legend(names: string[], colours: readonly Color[], o: { basis?: number; lift?: number; gap?: number; edge?: number; sides?: number } = {}): Node {
  const edge = o.edge ?? 5
  const sides = o.sides ?? edge
  const item = (i: number): Node => ({
    id: `lg${i}`,
    kind: 'row',
    name: 'Legend item',
    slot: {},
    style: { base: { align: 'center', gap: 6, ...(o.basis ? { width: pct(o.basis), justify: 'center' as const } : {}) }, phone: { direction: 'row' } },
    children: [{ id: `lg${i}d`, kind: 'box', name: 'Key', slot: {}, style: { base: { width: px(8), height: px(8), radius: 2, bg: colours[i % colours.length] } } }, text(`lg${i}t`, 'p', names[i], { size: 12, lineHeight: 16 / 12, margin: 0 })],
  })
  return {
    id: 'legend',
    kind: 'box',
    name: 'Legend',
    slot: {},
    style: { base: { position: 'absolute', inset: { left: px(sides), right: px(sides), bottom: px(edge) } } },
    children: [{ id: 'lgrow', kind: 'row', name: 'Legend row', slot: {}, style: { base: { justify: 'center', align: 'center', wrap: true, gap: o.gap ?? 8, padding: [12, 0, 0, 0], move: { x: px(0), y: px(-(o.lift ?? 0)) } }, phone: { direction: 'row' } }, children: names.map((_, i) => item(i)) }],
  }
}
