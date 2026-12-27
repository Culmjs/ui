import type { Color, Decl, Node, SceneMark, Setting, StateDecl } from '@culmjs/core'
import { c, CHART_AXIS, CHART_GREY } from '../palette.ts'
import { cardValues } from '../styles/card.ts'
import type { Ink, Prim } from './chart-geometry.ts'
import type { ChartData } from './chart-data.ts'
import { LUCIDE, type IconName } from './icon-shape.ts'
import { chooseOf } from './style.ts'

// shadcn charts (new-york-v4/charts/*.tsx + ui/chart.tsx at c666d3cf): recharts drawn at build and edit time. The geometry is chart-geometry.ts (checked number by number against the svg the live site draws); this file is the card, the shape marks and the `data` setting that re-runs the geometry (a SettingFn: the block's shape is computed from the data, not stored as a picture).
// Pilot (task-w3-charts-pilot.md). Colours: `CHART` is the palette's chart-1..5, each Look's own (palette.ts, themes.ts).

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
const paint = (p: { fill: Ink; gradient?: boolean; fillAlpha?: number }) => (p.fillAlpha !== undefined ? { ...(inkColour(p.fill) as object), alpha: p.fillAlpha } as Color : p.gradient ? { angle: 180, stops: [{ color: inkColour(p.fill), at: 5, alpha: 0.8 }, { color: inkColour(p.fill), at: 95, alpha: 0.1 }] } : inkColour(p.fill))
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
    else if (p.t === 'path') out.push({ path: p.d, fill: p.fill ? paint(p as { fill: Ink; gradient?: boolean; fillAlpha?: number }) : 'none', ...(p.stroke ? { stroke: { color: inkColour(p.stroke), width: p.sw ?? 1, ...(p.dash ? { dash: [p.dash, p.dash] as [number, number] } : {}) } } : {}), ...(p.fillOpacity !== undefined ? { opacity: p.fillOpacity } : {}) })
  }
  flush()
  return out
}

export const text = (id: string, level: string, words: string, base: Record<string, unknown>): Node => ({ id, kind: 'text', name: id[0].toUpperCase() + id.slice(1), slot: {}, props: { level, runs: [{ text: words }] }, style: { base } })

/** lucide's trending-up (stroke 2, round) as a 16 px shape: the table's outline. */
const TRENDING = LUCIDE['trending-up'].d
export const trending: Node = {
  id: 'trend',
  kind: 'shape',
  name: 'Trending up',
  slot: {},
  props: { geometry: { type: 'scene', view: [24, 24] }, marks: [{ path: TRENDING, fill: c('foreground') }], label: 'Trending up' },
  style: { base: { width: px(16), height: px(16) } },
}

/** A lucide icon from the table as a `size` px shape: stroked (2 of 24) or, where the table holds its outline, filled; `extra` marks go on top (a disc inside a ring). */
export const iconNode = (id: string, name: IconName, size: number, colour: Color, extra: SceneMark[] = []): Node => ({
  id,
  kind: 'shape',
  name: `Icon ${name}`,
  slot: {},
  props: { geometry: { type: 'scene', view: [24, 24] }, marks: [{ path: LUCIDE[name].d, ...('filled' in LUCIDE[name] ? { fill: colour } : { fill: 'none', stroke: { color: colour, width: 2 } }) }, ...extra] }, // decorative: no label, core hides it from a screen reader
  style: { base: { width: px(size), height: px(size) } },
})

export type CardText = { title: string; description: string; line1: string; line2: string }

export type Trend = 'up' | 'down' | 'none'
/** The arrow of the footer's first line: shadcn's trending-up, or trending-down (the author's word for a figure that fell). */
export const trendNode = (dir: Exclude<Trend, 'none'>): Node => (dir === 'up' ? structuredClone(trending) : { ...structuredClone(trending), name: 'Trending down', props: { geometry: { type: 'scene', view: [24, 24] }, marks: [{ path: LUCIDE['trending-down'].d, fill: c('foreground') }], label: 'Trending down' } })
/** CardFooter: two lines (the first medium weight with the arrow, the second muted); a line that is absent is no row, and with neither there is no footer. */
export function footNode(f: { line1?: string; line2?: string; trend: Trend }, o: { centred?: boolean; top?: boolean; footPad?: number }): Node | undefined {
  const line = (id: string, words: string, muted: boolean, withIcon: boolean): Node => ({
    id,
    kind: 'row',
    name: 'Line',
    slot: {},
    style: { base: { gap: 8, align: o.top && !muted ? 'start' : 'center', ...(o.centred ? { justify: 'center' as const } : {}) }, phone: { direction: 'row' } }, // a row folds to a column on a phone unless its phone layer says row
    children: [text(`${id}t`, 'p', words, { size: 14, lineHeight: 1, ...(muted ? { color: c('muted-foreground') } : { weight: 500 }), margin: 0 }), ...(withIcon && f.trend !== 'none' ? [trendNode(f.trend)] : [])],
  })
  if (f.line1 === undefined && f.line2 === undefined) return undefined
  return {
    id: 'foot',
    kind: 'column',
    name: 'Footer',
    slot: o.centred ? { align: 'center' } : {},
    ...(f.line1 === undefined && f.trend !== 'none' ? { name: `Footer, arrow ${f.trend}` } : {}), // the arrow is the first line's: with that line emptied it is kept here, for when the words come back
    style: { base: { gap: 8, ...(o.footPad ? { padding: [o.footPad, 0, 0, 0] as [number, number, number, number] } : {}), ...(o.centred ? { align: 'center' as const } : {}) } },
    children: [...(f.line1 !== undefined ? [line('l1', f.line1, false, true)] : []), ...(f.line2 !== undefined ? [line('l2', f.line2, true, false)] : [])],
  }
}
/** The footer a card holds now: its words and arrow, read from the tree (a missing line is undefined). */
export function footOf(root: Node): { line1?: string; line2?: string; trend: Trend } {
  const foot = root.children?.find((n) => has(n, 'foot'))
  const w = (id: string) => { const n = foot?.children?.flatMap((l) => l.children ?? []).find((x) => has(x, id)); return n ? ((n.props as { runs?: { text?: string }[] }).runs ?? []).map((r) => r.text ?? '').join('') : undefined }
  const icon = foot?.children?.flatMap((l) => l.children ?? []).find((x) => has(x, 'trend'))
  const kept = /arrow (up|down)$/.exec(foot?.name ?? '')?.[1] as 'up' | 'down' | undefined
  return { line1: w('l1t'), line2: w('l2t'), trend: icon ? ((icon.props as { label?: string }).label === 'Trending down' ? 'down' : 'up') : kept ?? 'none' }
}

/** A line or area card draws nothing past itself: its hover columns reach half a step past the plot, over a neighbour. A layer of a state that is always on, not a base style: core then writes the card's own rule once for every chart on the page and a short rule for the clip, where a base style would be a second copy of the card (about 300 B on a mixed page: when it was counted, as the clip went in, 306 of the 50,010 three-chart pages that built then no longer did; not recounted since) and a width layer needs a block above the card. The state is `clip`: always `on`, because no block, trigger or setting ever sets it (__tests__/chart-clip.spec), and it is written on the card in the html, so it holds without script (chart-neighbour.spec). */
const CLIP: { state: StateDecl; when: { state: string; is: string; decl: { overflow: 'clip' } } } = { state: { name: 'clip', values: 'on-off', initial: 'on' }, when: { state: 'clip', is: 'on', decl: { overflow: 'clip' } } }
/** The New York card around a chart: CardHeader, CardContent, CardFooter, as card.ts draws them (the card's 24 px padding and gap; `items-start` footer rows of text-sm). `content` is the chart's own node(s). */
export function card(t: CardText | Pick<CardText, 'title' | 'description'>, content: Node[], o: { centred?: boolean; top?: boolean; headPad?: number; footPad?: number; /** `CLIP` */ clip?: boolean } = {}): Node {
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
  return {
    id: 'root',
    kind: 'column',
    name: 'Chart card',
    slot: {},
    ...(o.clip ? { state: [CLIP.state] } : {}),
    style: { ...(o.clip ? { when: [CLIP.when] } : {}), base: { padding: v.pad, gap: v.gap, radius: v.radius, border: { width: 1, color: c('border') }, bg: c('card'), color: c('card-foreground'), shadow: { style: 'shadcn-shadow-sm' } } },
    // CardContent is not a node of its own (one level less: a chart stays inside core's 12 levels of nesting in a page): the chart, the data and the table are the card's children, between the header and the footer
    children: [head, ...content, ...('line1' in t ? [footNode({ line1: (t as CardText).line1, line2: (t as CardText).line2, trend: 'up' }, o)!] : [])],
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
/** The series' names live in a node of their own, never as a row of the data text: `set` is what the author's `names` says, `head` what the data's first line said. Both empty: no node. */
export type NameState = { set: string[]; head: string[] }
export const namesNode = (st: NameState): Node[] => (st.set.some(Boolean) || st.head.some(Boolean) ? [{ id: 'names', kind: 'text', name: 'Series names', slot: {}, props: { level: 'p', runs: [{ text: JSON.stringify(st) }] }, style: { base: { hidden: true } } }] : [])
export const namesOf = (root: Node): NameState => {
  const n = body(root).find((x) => has(x, 'names'))
  if (!n) return { set: [], head: [] }
  try { const j = JSON.parse(((n.props as { runs: { text: string }[] }).runs[0]).text) as NameState; return { set: j.set ?? [], head: j.head ?? [] } } catch { return { set: [], head: [] } }
}

/** The shape's name (core: `label`, at most 120 characters): what the chart is, its series and how many rows. Every value is in the data table, which stays in the page for a screen reader (`SR_ONLY`), after the chart. */
export const describe = (title: string, names: string[], d: ChartData): string => short120(`${title}: ${names.slice(0, d.values.length).join(' and ')}, ${d.labels.length} ${d.labels.length === 1 ? 'row' : 'rows'}. The numbers are in the data table after it.`)
/** The name of a chart that has no series names to say (a pie, a radial): what it is and how many parts. */
export const describeParts = (title: string, n: number, parts: string): string => short120(`${title}, ${n} ${n === 1 ? parts.replace(/s$/, '') : parts}. The numbers are in the data table after it.`)

/** The chart's data as a table in a `details`, hidden until the `table` setting shows it: the way to every value (a screen reader gets the table, a sighted reader opens it). Every type with data has one. */
export const dataTable = (d: ChartData, names: string[], hidden: boolean): Node => {
  // the cells carry their text (size, padding, weight on the cell, the text inside has none of its own): one css class a kind, not two
  const cell = (id: string, words: string, head = false): Node => ({ id, kind: 'table-cell', name: 'Cell', slot: {}, style: { base: { padding: [4, 8, 4, 8], size: 12, lineHeight: 16 / 12, ...(head ? { weight: 500 } : {}) } }, children: [text(`${id}t`, 'p', words, { margin: 0 })] })
  const row = (r: number, words: string[], head = false): Node => ({ id: `row${r}`, kind: 'table-row', name: 'Row', slot: {}, style: { base: { borderBottom: { width: 1, color: c('border') } } }, children: words.map((w, k) => cell(`r${r}c${k}`, w, head)) })
  const series = d.values.map((_, k) => names[k] ?? `Series ${k + 1}`)
  // a table in a box, not a `details` (the summary's marker css is 0.4 KB a page, and a table that is hidden is no more reachable inside a closed disclosure); the box is what is hidden (a hidden `table` element is shown again by the phone's rules)
  return { id: 'datatable', kind: 'box', name: 'Data table', slot: {}, style: { base: { ...(hidden ? SR_ONLY : { width: 'fill' }) } }, children: [{ id: 'tbl', kind: 'table', name: 'Table', slot: {}, props: { header: true }, style: { base: { width: 'fill', color: c('foreground') } }, children: [row(0, ['', ...series], true), ...d.labels.map((l, i) => row(i + 1, [l, ...d.values.map((v) => String(v[i]))]))] }] }
}
/** Out of sight and out of the flow, in the page for a screen reader: a 1 px box that clips (no display:none, which takes the table out of the accessibility tree; no focus stop: it holds no control; no width on the page: it is out of the flow). */
export const SR_ONLY = { position: 'absolute' as const, width: px(1), height: px(1), overflow: 'clip' as const }
export const isSrOnly = (n: Node | undefined): boolean => { const b = n?.style?.base as { position?: string; hidden?: boolean } | undefined; return b?.position === 'absolute' || !!b?.hidden }
/** The `table` setting: 'show' draws the table under the chart; hidden, it is still there for a screen reader (`SR_ONLY`). Actions, not a function: core must be able to tell that a block with the table shown is still the block as inserted (`isAsInserted`), or `check` allows nothing on it. `show` writes a width so that it reads back as itself. */
export const tableSetting = (): Setting => {
  const hide: Record<string, unknown> = { 'datatable.style.base.position': 'absolute', 'datatable.style.base.width': px(1), 'datatable.style.base.height': px(1), 'datatable.style.base.overflow': 'clip' }
  return { key: 'table', label: 'Data table (a screen reader always reads it; Show draws it)', type: 'select', options: [{ label: 'Hide', value: '' }, { label: 'Show', value: 'show' }], actions: [{ do: 'choose', options: chooseOf({ '': hide, show: { 'datatable.style.base.width': 'fill' } }), default: '' }] }
}

/** recharts' legend (ui/chart.tsx `ChartLegendContent`): a wrapper 5 px in from the chart's edges at its bottom (the wrapper is `bottom: 5px; left: 5px; width: chart - 10`), a `flex items-center justify-center pt-3` row of the items, each a 8 px dot (radius 2) and the name 12 px, 6 px apart; `basis` is the demos' `*:basis-1/4` (a percent of the row), `lift` their `-translate-y-2`, `gap` their `gap-2`. */
export function legend(names: string[], colours: readonly Color[], o: { basis?: number; lift?: number; gap?: number; edge?: number; sides?: number; /** each series' icon in place of its key (ChartLegendContent: 12 px, muted) */ icons?: IconName[] } = {}): Node {
  const edge = o.edge ?? 5
  const sides = o.sides ?? edge
  const item = (i: number): Node => ({
    id: `lg${i}`,
    kind: 'row',
    name: 'Legend item',
    slot: {},
    style: { base: { align: 'center', gap: 6, ...(o.basis ? { width: pct(o.basis), justify: 'center' as const } : {}) }, phone: { direction: 'row' } },
    children: [o.icons?.[i] ? iconNode(`lg${i}d`, o.icons[i], 12, c('muted-foreground')) : { id: `lg${i}d`, kind: 'box', name: 'Key', slot: {}, style: { base: { width: px(8), height: px(8), radius: 2, bg: colours[i % colours.length] } } }, text(`lg${i}t`, 'p', names[i], { size: 12, lineHeight: 16 / 12, margin: 0 })],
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
