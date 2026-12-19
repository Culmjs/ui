import type { BlockDef, Node, Setting, SettingFn } from '@culmjs/core'
import { CHART_COLOURS } from '../palette.ts'
import { cartesian, grid5Of, SWAP, WIDE, type Cart, type Margin } from './chart-cartesian.ts'
import { DATA_RULE, LIMITS, parseData, type ChartData, type ChartType } from './chart-data.ts'
import { area, bars, lineDots, niceMax, type Cartesian } from './chart-geometry.ts'
import { centreText, pie, radarChart, radialChart } from './chart-polar.ts'
import { body, card, dataNode, dataOf, dataTable, describe, fromRuns, frame, has, named, tableSetting, type CardText } from './chart-parts.ts'
import { hoverLayer, type Place, type Tip } from './chart-tooltip.ts'

// shadcn's charts, one block per demo with shadcn's name (`shadcn.chart-area-default`), from one table of rows and one `chartBlock(row)` (round 3). A demo is a row, a capture of the live site and a spec line. The `data` setting is a settings function of the same block, so a stacked or horizontal demo is never redrawn as a grouped one.

export type Row = {
  name: string
  type: ChartType
  card: Pick<CardText, 'title' | 'description'> & Partial<Pick<CardText, 'line1' | 'line2'>>
  /** the footer: absent for none; `icon-first` rows are `flex gap-2` (text at the top of the icon), `centre` is a centred `flex-col` footer */
  footer?: 'icon-centre' | 'icon-top' | 'centre'
  headPad?: number
  /** the block's own data (`label,value,...` per line) and the series' names */
  data: string
  names: string[]
  /** the axis label of a row: the first 3 letters (the demos' month formatter), or the weekday of an ISO date as the site's browser showed it */
  tick?: 'slice3' | 'weekday'
  /** the name a screen reader hears */
  aria: string
  opts?: { dots?: boolean; stacked?: boolean; radius?: number; inner?: number; grid?: boolean; centreText?: string; margin?: Margin; valueLabels?: boolean; indicator?: 'dot' | 'line' | 'dashed' | 'none'; hideLabel?: boolean; hideIndicator?: boolean; /** the tooltip's label: a fixed text (`labelKey`) or the date as `toLocaleDateString` formats it (`labelFormatter`) */ label?: string | 'date-long'; defaultIndex?: number; /** where the tooltip sits (px from the chart box's top: wide, phone) */ tipTop?: [number, number]; noHover?: boolean }
}

const MONTHS = 'January,186\nFebruary,305\nMarch,237\nApril,73\nMay,209\nJune,214'
const TWO = 'January,186,80\nFebruary,305,200\nMarch,237,120\nApril,73,190\nMay,209,130\nJune,214,140'
const BROWSERS = 'chrome,275\nsafari,200\nfirefox,187\nedge,173\nother,90'
const TIP = '2024-07-15,450,300\n2024-07-16,380,420\n2024-07-17,520,120\n2024-07-18,140,550\n2024-07-19,600,350\n2024-07-20,480,400'
const FOOT = { line1: 'Trending up by 5.2% this month', line2: 'Showing total visitors for the last 6 months' }

/** The pilots and the demos built so far. */
export const ROWS: Row[] = [
  { name: 'chart-area-default', type: 'area', card: { title: 'Area Chart', description: 'Showing total visitors for the last 6 months', line1: FOOT.line1, line2: 'January - June 2024' }, footer: 'icon-centre', data: MONTHS, names: ['Desktop'], tick: 'slice3', aria: 'Area chart', opts: { indicator: 'line' } },
  { name: 'chart-bar-multiple', type: 'bar', card: { title: 'Bar Chart - Multiple', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: TWO, names: ['Desktop', 'Mobile'], tick: 'slice3', aria: 'Bar chart', opts: { indicator: 'dashed' } },
  { name: 'chart-line-dots', type: 'line', card: { title: 'Line Chart - Dots', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: MONTHS, names: ['Desktop'], tick: 'slice3', aria: 'Line chart', opts: { dots: true, hideLabel: true } },
  { name: 'chart-pie-donut-text', type: 'pie', card: { title: 'Pie Chart - Donut with Text', description: 'January - June 2024', ...FOOT }, footer: 'centre', data: 'chrome,275\nsafari,200\nfirefox,287\nedge,173\nother,190', names: ['Visitors'], aria: 'Donut chart of visitors by browser', opts: { inner: 60, centreText: 'Visitors' } },
  { name: 'chart-radar-default', type: 'radar', card: { title: 'Radar Chart', description: 'Showing total visitors for the last 6 months', line1: FOOT.line1, line2: 'January - June 2024' }, footer: 'centre', headPad: 16, data: 'January,186\nFebruary,305\nMarch,237\nApril,273\nMay,209\nJune,214', names: ['Desktop'], aria: 'Radar chart of visitors by month' },
  { name: 'chart-radial-simple', type: 'radial', card: { title: 'Radial Chart', description: 'January - June 2024', ...FOOT }, footer: 'centre', data: 'chrome,275\nsafari,200\nfirefox,187\nedge,173\nother,90', names: ['Visitors'], aria: 'Radial chart of visitors by browser' },
  { name: 'chart-tooltip-default', type: 'bar', card: { title: 'Tooltip - Default', description: 'Default tooltip with ChartTooltipContent.' }, data: TIP, names: ['Running', 'Swimming'], tick: 'weekday', aria: 'Stacked bar chart of running and swimming', opts: { stacked: true, grid: false, defaultIndex: 1 } },
  // the first batch of round 3: the demos that are an option of a pilot (bar-default, line-default, the pies without text), the tooltip variants (one tooltip content each, over the tooltip-default chart) and the two charts with labels over their marks
  { name: 'chart-bar-default', type: 'bar', card: { title: 'Bar Chart', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: 'January,186\nFebruary,305\nMarch,237\nApril,73\nMay,209\nJune,214', names: ['Desktop'], tick: 'slice3', aria: 'Bar chart', opts: { radius: 8, hideLabel: true } },
  { name: 'chart-line-default', type: 'line', card: { title: 'Line Chart', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: MONTHS, names: ['Desktop'], tick: 'slice3', aria: 'Line chart', opts: { hideLabel: true } },
  { name: 'chart-pie-donut', type: 'pie', card: { title: 'Pie Chart - Donut', description: 'January - June 2024', ...FOOT }, footer: 'centre', data: BROWSERS, names: ['Visitors'], aria: 'Donut chart of visitors by browser', opts: { inner: 60 } },
  { name: 'chart-pie-simple', type: 'pie', card: { title: 'Pie Chart', description: 'January - June 2024', ...FOOT }, footer: 'centre', data: BROWSERS, names: ['Visitors'], aria: 'Pie chart of visitors by browser', opts: { inner: 0 } },
  { name: 'chart-pie-separator-none', type: 'pie', card: { title: 'Pie Chart - Separator None', description: 'January - June 2024', ...FOOT }, footer: 'centre', data: BROWSERS, names: ['Visitors'], aria: 'Pie chart of visitors by browser', opts: { inner: 0 } },
  { name: 'chart-bar-label', type: 'bar', card: { title: 'Bar Chart - Label', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: MONTHS, names: ['Desktop'], tick: 'slice3', aria: 'Bar chart', opts: { radius: 8, hideLabel: true, valueLabels: true, margin: { t: 20, r: 0, b: 0, l: 0 } } },
  { name: 'chart-line-label', type: 'line', card: { title: 'Line Chart - Label', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: MONTHS, names: ['Desktop'], tick: 'slice3', aria: 'Line chart', opts: { dots: true, indicator: 'line', valueLabels: true, margin: { t: 20, r: 12, b: 0, l: 12 } } },
  { name: 'chart-tooltip-indicator-line', type: 'bar', card: { title: 'Tooltip - Line Indicator', description: 'Tooltip with line indicator.' }, data: TIP, names: ['Running', 'Swimming'], tick: 'weekday', aria: 'Stacked bar chart of running and swimming', opts: { stacked: true, grid: false, defaultIndex: 1, indicator: 'line' } },
  { name: 'chart-tooltip-indicator-none', type: 'bar', card: { title: 'Tooltip - No Indicator', description: 'Tooltip with no indicator.' }, data: TIP, names: ['Running', 'Swimming'], tick: 'weekday', aria: 'Stacked bar chart of running and swimming', opts: { stacked: true, grid: false, defaultIndex: 1, hideIndicator: true } },
  { name: 'chart-tooltip-label-none', type: 'bar', card: { title: 'Tooltip - No Label', description: 'Tooltip with no label.' }, data: TIP, names: ['Running', 'Swimming'], tick: 'weekday', aria: 'Stacked bar chart of running and swimming', opts: { stacked: true, grid: false, defaultIndex: 1, hideIndicator: true, hideLabel: true, tipTop: [124.5, 30.5] } },
  { name: 'chart-tooltip-label-custom', type: 'bar', card: { title: 'Tooltip - Custom label', description: 'Tooltip with custom label from chartConfig.' }, data: TIP, names: ['Running', 'Swimming'], tick: 'weekday', aria: 'Stacked bar chart of running and swimming', opts: { stacked: true, grid: false, defaultIndex: 1, indicator: 'line', label: 'Activities' } },
  { name: 'chart-tooltip-label-formatter', type: 'bar', card: { title: 'Tooltip - Label Formatter', description: 'Tooltip with label formatter.' }, data: TIP, names: ['Running', 'Swimming'], tick: 'weekday', aria: 'Stacked bar chart of running and swimming', opts: { stacked: true, grid: false, defaultIndex: 1, label: 'date-long' } },
]

const AREA_MARGIN = { t: 0, r: 12, b: 0, l: 12 }
const BAR_MARGIN = { t: 5, r: 5, b: 5, l: 5 }
/** The weekday the site's own browser showed for an ISO date: `new Date("2024-07-15").toLocaleDateString("en-US", { weekday: "short" })` is UTC midnight shown west of UTC, the day before. */
const weekday = (iso: string) => { const t = Date.parse(`${iso}T00:00:00Z`); return Number.isFinite(t) ? ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'][new Date(t).getUTCDay()] : iso }
const axisLabel = (row: Row, l: string) => (row.tick === 'slice3' ? l.slice(0, 3) : row.tick === 'weekday' ? weekday(l) : l)
const fmt = (n: number) => n.toLocaleString('en-US')

/** The date as the site's browser wrote it: a UTC midnight shown west of UTC is the day before (see `weekday`). */
const dateLong = (iso: string) => { const t = Date.parse(`${iso}T00:00:00Z`); return Number.isFinite(t) ? new Date(t - 864e5).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : iso }
const tips = (row: Row, d: ChartData): Tip[] =>
  d.labels.map((l, i) => ({
    ...(row.opts?.hideLabel ? {} : { label: row.opts?.label === 'date-long' ? dateLong(l) : row.opts?.label ?? l }),
    indicator: row.opts?.hideIndicator ? 'none' : row.opts?.indicator ?? 'dot',
    rows: d.values.map((v, k) => ({ colour: CHART_COLOURS[k % CHART_COLOURS.length], name: row.names[k] ?? `Series ${k + 1}`, value: fmt(v[i]) })),
  }))

/** The chart node(s) of a row drawn from `d`. */
function chart(row: Row, d: ChartData): Node[] {
  const o = row.opts ?? {}
  const labels = d.labels.map((l) => axisLabel(row, l))
  const name = describe(row.aria, row.names, d)
  const sd = { labels, values: d.values }
  const flat = (draw: (c: Cartesian) => ReturnType<typeof area>) => (w: number, h: number) => draw({ w, h: h + 30, margin: { t: 0, r: 0, b: 0, l: 0 } })
  const margin = o.margin ?? (row.type === 'bar' ? BAR_MARGIN : AREA_MARGIN)
  const place: Place = { top: o.tipTop ?? [38.5, 8.5], swap: SWAP, wide: WIDE, margin }
  const hover = o.noHover ? { columns: [] as Node[], floating: [] as Node[], state: undefined } : hoverLayer({ id: 'h', n: d.labels.length, mode: row.type === 'bar' ? 'bands' : 'points', tips: tips(row, d), initial: o.defaultIndex, place })
  const max = niceMax(Math.max(...(o.stacked ? d.labels.map((_, i) => d.values.reduce((a, v) => a + v[i], 0)) : d.values.flat())))
  const n = d.labels.length
  const valueLabels = o.valueLabels ? d.values[0].map((v, i) => ({ x: row.type === 'bar' ? (i + 0.5) / n : i / Math.max(1, n - 1), y: 1 - v / max, text: String(v) })) : undefined
  const base = { id: 'plot', labels, name, over: hover.columns, floating: hover.floating, ...(hover.state ? { state: hover.state } : {}) } as const
  let cart: Cart | undefined
  if (row.type === 'area') {
    const prims = flat((cc) => area(cc, sd))
    cart = { ...base, margin, mode: 'points', tickMargin: 8, how: 'reveal', grid5: grid5Of(margin), fill: (w, h) => prims(w, h).filter((p) => p.t === 'path' && p.fill), strokes: (w, h) => prims(w, h).filter((p) => p.t === 'path' && p.stroke) }
  } else if (row.type === 'line') {
    const prims = flat((cc) => lineDots(cc, sd))
    cart = { ...base, margin, mode: 'points', tickMargin: 8, how: 'reveal', grid5: grid5Of(margin), ...(valueLabels ? { valueLabels } : {}), strokes: (w, h) => prims(w, h).filter((p) => p.t === 'path'), ...(o.dots ? { dotsOf: (w: number, h: number) => prims(w, h).filter((p) => p.t === 'circle') } : {}) }
  } else if (row.type === 'bar') {
    const prims = flat((cc) => bars(cc, sd, { stacked: o.stacked, radius: o.radius, grid: o.grid }))
    cart = { ...base, margin, mode: 'bands', tickMargin: 10, how: 'rise', ...(valueLabels ? { valueLabels } : {}), ...(o.grid === false ? {} : { grid5: grid5Of(margin) }), bars: (w, h) => prims(w, h).filter((p) => p.t === 'path') }
  }
  if (cart) {
    return [cartesian(cart)]
  }
  const v = d.values[0]
  if (row.type === 'pie') return [pie(v, d.labels, { inner: o.inner ?? 0, title: row.aria, ...(o.centreText ? { text: centreText(fmt(v.reduce((a, b) => a + b, 0)), o.centreText) } : {}) })]
  if (row.type === 'radar') return [radarChart(d.labels, v, { title: row.aria })]
  return [radialChart(v, d.labels, { title: row.aria })]
}

const SERIES = (row: Row) => row.names

function tree(row: Row, d: ChartData, text: string, tableHidden = true): Node {
  const f = row.footer
  const t = { ...row.card, ...(f ? { line1: row.card.line1 ?? '', line2: row.card.line2 ?? '' } : {}) }
  return card(f ? (t as CardText) : { title: t.title, description: t.description }, [...chart(row, d), dataNode(text), dataTable(d, SERIES(row), tableHidden)], { centred: f === 'centre', top: f === 'icon-top', ...(row.headPad ? { headPad: row.headPad } : {}) })
}

/** What the setting rebuilds: every child of the card but its header and footer, from the data that was understood. */
const dataFn = (row: Row, fallback: ChartData): SettingFn => ({
  read: dataOf,
  apply: (root, value) => {
    const { data, text } = parseData(fromRuns(value), row.type, fallback)
    const was = body(root).find((n) => has(n, 'datatable'))
    const rebuilt = tree(row, data, text, was ? !!was.style?.base?.hidden : true)
    const { head, foot } = frame(root)
    root.children = [...head, ...named(root, body(rebuilt)), ...foot]
    return root
  },
})

const guideOf = (row: Row) => `shadcn's ${row.name}. ${DATA_RULE}`.slice(0, 500)

export function chartBlock(row: Row): BlockDef {
  const fallback = parseData(row.data, row.type, { labels: ['A', 'B', 'C'], values: [[1, 2, 3]] }).data
  const id = `shadcn.${row.name}`
  const settings: Setting[] = [
    { key: 'title', label: 'Title', type: 'text', actions: [{ do: 'set', path: 'title.props.runs' }] },
    { key: 'description', label: 'Description', type: 'text', actions: [{ do: 'set', path: 'description.props.runs' }] },
    { key: 'data', label: `Data (${LIMITS[row.type].min}+ rows: label,value per line; 1,200 is two values)`, type: 'textarea', fn: `${id}.data` },
    tableSetting,
  ]
  return { id, version: 1, name: row.card.title, category: 'content', guide: guideOf(row), looks: [{ id: 'default', name: 'Default', tree: tree(row, fallback, parseData(row.data, row.type, fallback).text) }], settings }
}

export const chartBlocks = (): BlockDef[] => ROWS.map(chartBlock)
export const chartSettingFns = (): Record<string, SettingFn> => Object.fromEntries(ROWS.map((r) => [`shadcn.${r.name}.data`, dataFn(r, parseData(r.data, r.type, { labels: ['A', 'B', 'C'], values: [[1, 2, 3]] }).data)]))
