import type { Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { cardValues } from '../styles/card.ts'
import { cartesian } from './chart-cartesian.ts'
import type { ChartData } from './chart-data.ts'
import { area, type Prim } from './chart-geometry.ts'
import { dayLabel, keptLabels, years } from './chart-interactive.ts'
import { CHART, dataNode, dataTable, describe, legend, text } from './chart-parts.ts'
import { chartSelect } from './chart-select.ts'

// chart-area-interactive (round 7): a card whose Select chooses the days the stacked, gradient areas draw: the last 90, 30 or 7 days of the data (the demo keeps the rows from the last date less that many days, so 91, 31 and 8 days). The card is `pt-0`; its header a row (the title and, from `sm`, the 160 px Select, under that width none and the 90 days); the chart is 250 px, its margins 5 px and a legend row under the axis (63 px of the 250 under the plot). One panel of areas and strokes for each range, shown by the card's state `range`; the areas are drawn once, at the widest design, and the strokes at three widths. The x labels of each range are rows of their own, as in the line (the set recharts keeps changes with the width).
export const RANGES = [{ key: 'r90', label: 'Last 3 months', days: 90 }, { key: 'r30', label: 'Last 30 days', days: 30 }, { key: 'r7', label: 'Last 7 days', days: 7 }] as const
const MARGIN = { t: 5, r: 5, b: 33, l: 5 }
const DESIGNS = [372, 784, 1230]
const CUTS = [Math.round(Math.sqrt(372 * 784)), Math.round(Math.sqrt(784 * 1230))]
const LABEL_AT = [372, 784, 1230]
const SM = 638
const BORDER = { width: 1, color: c('border') }

/** The rows of the last `days` days: the demo's `date >= last date - days` (UTC days); labels that are not dates keep the last `days + 1` rows. */
export function rangeRows(labels: string[], days: number): number[] {
  const t = labels.map((l) => (/^\d{4}-\d{2}-\d{2}$/.test(l) ? Date.parse(`${l}T00:00:00Z`) : NaN))
  const idx = labels.map((_, i) => i)
  if (t.every(Number.isFinite)) {
    const from = Math.max(...t) - days * 864e5
    const rows = idx.filter((i) => t[i] >= from)
    if (rows.length >= 2) return rows
  }
  return idx.slice(-Math.max(2, days + 1))
}

const flat = (draw: (cc: { w: number; h: number; margin: { t: number; r: number; b: number; l: number } }) => Prim[]) => (w: number, h: number) => draw({ w, h: h + 30, margin: { t: 0, r: 0, b: 0, l: 0 } })

export function areaInteractiveCard(o: { title: string; description: string; names: string[]; d: ChartData; text: string; tableHidden: boolean; active: number }): Node {
  const v = cardValues['new-york']
  const d: ChartData = { labels: o.d.labels, values: [0, 1].map((k) => o.d.values[k] ?? o.d.labels.map(() => 0)) }
  const state = 'range'
  const sets = RANGES.map((r) => {
    const rows = rangeRows(d.labels, r.days)
    return { r, labels: rows.map((i) => dayLabel(d.labels[i], years(d.labels))), values: d.values.map((vs) => rows.map((i) => vs[i])) }
  })
  const prims = (st: (typeof sets)[number]) => flat((cc) => area(cc, { labels: st.labels, values: st.values }, 8, { stack: 'stack', gradient: true, order: [1, 0], opacity: [0.6, 0.6] }))
  const chart = cartesian({
    id: 'plot',
    margin: MARGIN,
    mode: 'points',
    labels: sets[0].labels,
    tickMargin: 8,
    name: describe('Area chart', o.names, d),
    how: 'reveal',
    fixed: 250,
    gridCuts: [0, 0],
    panelState: state,
    designs: { widths: DESIGNS, cuts: CUTS },
    legend: legend(o.names, CHART, { gap: 16 }),
    labelSets: sets.map((st) => ({ tab: st.r.key, labels: st.labels, rows: LABEL_AT.map((w, k) => ({ ...keptLabels(st.labels, w, 'line', MARGIN.l), from: k ? w : undefined, to: k < LABEL_AT.length - 1 ? LABEL_AT[k + 1] : undefined })) })),
    panels: sets.map((st) => ({ tab: st.r.key, fill: (w, h) => prims(st)(w, h).filter((p) => p.t === 'path' && p.fill), strokes: (w, h) => prims(st)(w, h).filter((p) => p.t === 'path' && p.stroke) })),
  })
  const { trigger, panel } = chartSelect({ label: 'Choose the days', state, panel: 'panel', width: 160, size: 14, padLeft: 12, items: RANGES.map((r) => ({ value: r.key, label: r.label })), selected: RANGES[o.active].key })
  const head: Node = {
    id: 'head',
    kind: 'row',
    name: 'Head',
    slot: {},
    style: { phone: { direction: 'row' }, base: { direction: 'row', align: 'center', gap: 8, padding: [20, 24, 24, 24], borderBottom: BORDER } },
    children: [
      { id: 'headt', kind: 'column', name: 'Title', slot: { grow: 1 }, style: { base: { gap: 4 } }, children: [text('title', 'h3', o.title, { size: v.title.size, weight: v.title.weight, lineHeight: v.title.lineHeight, margin: 0 }), text('description', 'p', o.description, { size: 14, lineHeight: 20 / 14, color: c('muted-foreground'), margin: 0 })] },
      { id: 'selectw', kind: 'column', name: 'Select place', slot: {}, style: { base: { hidden: true }, atWidth: [{ min: SM, decl: { hidden: false } }] }, children: [trigger] },
    ],
  }
  const content: Node = { id: 'content', kind: 'column', name: 'Chart', slot: {}, style: { base: { padding: [16, 8, 0, 8] }, atWidth: [{ min: SM, decl: { padding: [24, 24, 0, 24] } }] }, children: [chart] }
  return {
    id: 'root',
    kind: 'column',
    name: 'Chart card',
    slot: {}, // sizes, not `grow`: a box and a grid refuse a root that grows; `width` also holds a row's card (queryWidth)
    state: [{ name: state, values: RANGES.map((r) => r.key), initial: RANGES[o.active].key }],
    style: { base: { width: 'fill', height: 'fill', padding: [0, 0, 24, 0], gap: v.gap, radius: v.radius, border: BORDER, bg: c('card'), color: c('card-foreground'), shadow: { style: 'shadcn-shadow-sm' }, queryWidth: true } },
    children: [head, content, panel, dataNode(o.text), dataTable(d, o.names, o.tableHidden)],
  }
}

/** The ids `check` names: the labels of each range's rows, the strokes and fills (laid over each other on purpose), the Select. */
export const areaLabelIds = (d: ChartData): string[] => RANGES.flatMap((r, k) => {
  const labels = rangeRows(d.labels, r.days).map((i) => dayLabel(d.labels[i], years(d.labels)))
  return LABEL_AT.flatMap((w, j) => keptLabels(labels, w, 'line', MARGIN.l).keep.map((i) => `plot${k}x${j}t${i}`))
}).sort()
