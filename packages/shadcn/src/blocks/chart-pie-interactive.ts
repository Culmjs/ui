import type { Node, SceneMark } from '@culmjs/core'
import { c } from '../palette.ts'
import { cardValues } from '../styles/card.ts'
import { donut, pieOuter, pieSpans } from './chart-geometry.ts'
import { square, still, sweep, wedge } from './chart-polar.ts'
import { dataNode, dataTable, short120, text } from './chart-parts.ts'
import { chartSelect } from './chart-select.ts'
import type { ChartData } from './chart-data.ts'

// chart-pie-interactive (round 7): a donut of 300 px (inner 60, rim 116) whose active sector stands 10 px out with a second ring 12 to 25 px past the rim, the month of the Select; the centre says that month's number. The card is `flex flex-col` (CardHeader is a grid: the Select sits under the title, at the right). One drawing for each month in a panel shown by the card's state `month`. recharts draws the pie in once, on load, and moving the active month animates nothing: the first month's panel has the wedges' 1.5 s sweep, the others are drawn finished. The sweep belongs to the panel, so choosing that month again shows its box again and plays it again (gap chart-interactive-pie-replay).
const SIZE = 300
export const MONTHS = 'january,186\nfebruary,305\nmarch,237\napril,173\nmay,209'
const cap = (l: string) => l[0].toUpperCase() + l.slice(1)

const centre = (value: number, name: string): SceneMark[] => [
  { label: value.toLocaleString('en-US'), at: [150, 150 + 0.26 * 30], anchor: 'middle', size: 30, weight: 700, fill: c('foreground') },
  { label: name, at: [150, 174 + 0.26 * 12], anchor: 'middle', size: 12, fill: c('muted-foreground') },
]

export function pieInteractiveCard(o: { /** the series' name: the caption under the number */ name: string; title: string; description: string; d: ChartData; text: string; tableHidden: boolean; active: number }): Node {
  const v = cardValues['new-york']
  const vals = o.d.values[0]
  const n = vals.length
  const outer = pieOuter(SIZE)
  const spans = pieSpans(vals)
  const names = o.d.labels.map(cap)
  const state = 'month'
  const m = (k: number) => `m${k}`
  const panelOf = (k: number): Node => {
    const motion = k === o.active
    const ring = still(`p${k}ring`, donut(SIZE, vals, 60, outer, { active: k, ring: true }), short120(`Donut chart of ${o.name}, ${names[k]} chosen. ${names.map((nm, i) => `${nm} ${vals[i]}`).join(', ')}.`), {}, SIZE)
    const label = { ...still(`p${k}text`, [], '', {}, SIZE), props: { geometry: { type: 'scene', view: [SIZE, SIZE] }, marks: centre(vals[k], o.name) } } as Node
    // the second ring is not swept: it comes with the finished ring at the end (it is 0.5 KB of css to turn it in, for a ring that is 13 px wide)
    const wedges = spans.flatMap((s, i) => ({ i, s })).reverse().flatMap(({ i, s }) => wedge(`p${k}w${i}`, 60, outer + (i === k ? 10 : 0), s.e, { series: i }, SIZE))
    const sq = square(`p${k}`, `Pie chart, ${names[k]} chosen`, [...(motion ? sweep(wedges, ring) : [ring]), label], SIZE)
    return { ...sq, style: { ...sq.style, base: { ...(sq.style!.base as object), hidden: true }, when: [{ state, is: m(k), decl: { hidden: false } }] } } as Node
  }
  const { trigger, panel } = chartSelect({ label: 'Choose the month', state, panel: 'panel', width: 130, size: 12, padLeft: 10, items: names.map((label, k) => ({ value: m(k), label, swatch: k })), selected: m(o.active) })
  const head: Node = {
    id: 'head',
    kind: 'column',
    name: 'Head',
    slot: {},
    style: { base: { gap: 8 } },
    children: [
      { id: 'headt', kind: 'column', name: 'Title', slot: {}, style: { base: { gap: 4 } }, children: [text('title', 'h3', o.title, { size: v.title.size, weight: v.title.weight, lineHeight: v.title.lineHeight, margin: 0 }), text('description', 'p', o.description, { size: 14, lineHeight: 20 / 14, color: c('muted-foreground'), margin: 0 })] },
      { id: 'heads', kind: 'row', name: 'Select place', slot: {}, style: { phone: { direction: 'row' }, base: { direction: 'row', justify: 'end' } }, children: [trigger] },
    ],
  }
  return {
    id: 'root',
    kind: 'column',
    name: 'Chart card',
    slot: {},
    state: [{ name: state, values: Array.from({ length: n }, (_, k) => m(k)), initial: m(o.active) }],
    style: { base: { padding: v.pad, gap: v.gap, radius: v.radius, border: { width: 1, color: c('border') }, bg: c('card'), color: c('card-foreground'), shadow: { style: 'shadcn-shadow-sm' } } },
    children: [head, ...Array.from({ length: n }, (_, k) => panelOf(k)), panel, dataNode(o.text), dataTable(o.d, [o.name], o.tableHidden)],
  }
}

/** What `check` names in its findings on this card as inserted: the first month's panel sweeps (the block is inserted with that month's, whatever `active` is: the setting moves the state only), so its wedge clips (an upper one for each sector, a lower one for those ending past half a turn), the sweep, and the ring and centre text of every month's panel lie over each other on purpose; and the Select (a button over its words and chevron; 34 px high). */
export const pieAllowParts = (): { overlap: string[]; tap: string[] } => {
  const spans = pieSpans(MONTHS.split('\n').map((l) => Number(l.split(',')[1])))
  const n = spans.length
  return {
    overlap: [...spans.flatMap((s, i) => [`p0w${i}uc`, ...(s.e > 180 ? [`p0w${i}lc`] : [])]), ...Array.from({ length: n }, (_, k) => [`p${k}ring`, `p${k}text`]).flat(), 'wedges', 'selectb', 'selectc', 'selectv'].sort(),
    tap: ['selectb'],
  }
}
