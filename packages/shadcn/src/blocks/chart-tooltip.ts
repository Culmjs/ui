import type { Color, Node, StateDecl } from '@culmjs/core'
import { c } from '../palette.ts'
import { pct, px, text } from './chart-parts.ts'

// ChartTooltipContent (ui/chart.tsx): `grid min-w-[8rem] gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl`, a label in font-medium and a row per series (an indicator, the name in muted-foreground, the value in font-mono font-medium). The panel is HTML; the hover is core states, kept in this one place (`hoverLayer`): the next core pack may open a layer on hover, and then only `hoverLayer` changes.

export type Row = { colour: Color; name: string; value: string }
export type Tip = { label?: string; rows: Row[]; indicator?: 'dot' | 'line' | 'dashed' | 'none' }

// the value is `tabular-nums` in ui/chart.tsx and core has no style for it: the box is measured on untabulated digits (5.5 px at 12 px) and the ink is drawn on tabulated ones (7.23), so the value's box is its drawn width, 7.23 px a digit
const line = (id: string, words: string, base: Record<string, unknown>): Node => text(id, 'p', words, { size: 12, lineHeight: 1, margin: 0, nowrap: true, ...base })

/** One series' row: `flex w-full gap-2` of an indicator, the name (growing) and the value. A single series with an indicator other than the dot nests the label in the row, as ui/chart.tsx does (`nestLabel`). Flat (no inner row) so that a chart stays under core's 12 levels of nesting. */
function row(id: string, r: Row, o: { indicator: NonNullable<Tip['indicator']>; nest?: string }): Node {
  const dot = o.indicator === 'dot'
  const mark: Node[] = o.indicator === 'none' ? [] : [{
    id: `${id}m`,
    kind: 'box',
    name: 'Indicator',
    slot: {},
    style: { base: { radius: 2, ...(dot ? { width: px(10), height: px(10), bg: r.colour } : o.indicator === 'line' ? { width: px(4), bg: r.colour } : { width: px(0), margin: [o.nest ? 2 : 0, 0, o.nest ? 2 : 0, 0], border: { width: 1.5, color: r.colour, style: 'dashed' } }) } },
  }]
  // nested: the label over the name, in one text of two runs (a column of two texts would be a level deeper); the lines are 15 px, 30 together as the two 12 px lines and their 6 px gap are
  const name: Node = o.nest
    ? { id: `${id}n`, kind: 'text', name: 'Name', slot: {}, props: { level: 'p', runs: [{ text: o.nest, style: { weight: 500 } }, { br: true }, { text: r.name, style: { color: c('muted-foreground') } }] }, style: { base: { width: 'fill', size: 12, lineHeight: 15 / 12, margin: 0 } } }
    : line(`${id}nm`, r.name, { color: c('muted-foreground'), width: 'fill' })
  return {
    id,
    kind: 'row',
    name: 'Row',
    slot: {},
    style: { base: { width: 'fill', gap: 8, align: dot ? 'center' : o.nest ? 'end' : 'stretch' }, phone: { direction: 'row' } },
    children: [...mark, name, line(`${id}n2`, r.value, { weight: 500, font: 'sys:mono', color: c('foreground'), width: px(+(7.23 * r.value.length).toFixed(2)) })],
  }
}

/** The panel: `id` prefixes every node id. It carries no position (the hover layer wraps it in a box that does), so that the panels of one chart share one css rule: the wrapper's position is the only thing that differs. */
export function panel(id: string, tip: Tip): Node {
  const indicator = tip.indicator ?? 'dot'
  const nest = tip.rows.length === 1 && indicator !== 'dot'
  return {
    id,
    kind: 'column',
    name: 'Tooltip',
    slot: {},
    style: {
      base: {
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
    children: [
      ...(tip.label && !nest ? [line(`${id}t`, tip.label, { weight: 500, lineHeight: 16 / 12 })] : []),
      ...tip.rows.map((r, i) => row(`${id}r${i}`, r, { indicator, ...(nest ? { nest: tip.label } : {}) })),
    ],
  }
}

/** Where recharts puts a tooltip: 10 px right of the active point or band, and `top` px down the chart box (read at the two widths the references were captured at: wide, phone; 38.5 and 8.5 for a tooltip with a label, 124.5 and 30.5 without; the rule between is not read: recharts places it from the pointer). It is a child of the chart box (one level less than the plot's overlay: a chart stays inside core's 12 levels of nesting in a page): its x is a percent of the chart's width drawn at the wide design, which is within a few pixels of the plot's at any other width. `move` follows no reading direction; the fractional y is a `move` (an inset snaps to a pixel). */
export type Place = { top: [number, number]; swap: number; /** the chart's content width at the wide design, and the plot's margins */ wide: number; margin: { l: number; r: number } }
/** The width of the box that holds a panel: the panel's own (a 12 px text is about 7.5 px a letter, the mono value 7.3) rounded up, so that the box does not reach past the chart. */
const boxWidth = (t: Tip): number => {
  const rows = Math.max(0, ...t.rows.map((r) => (t.indicator === 'none' ? 0 : 14) + 7.5 * r.name.length + 8 + 7.2 * r.value.length))
  return Math.ceil(Math.max(128, 22 + Math.max(rows, 7.5 * (t.label?.length ?? 0), t.rows.length === 1 && t.indicator !== 'dot' ? 7.5 * (t.label?.length ?? 0) + 7.2 * (t.rows[0]?.value.length ?? 0) : 0)) + 4)
}
const at = (frac: number, pl: Place, w: number): Node['style'] & object => {
  // x = margin.l + frac * (W - margin.l - margin.r) = frac * W + [(1 - frac) * margin.l - frac * margin.r]: a percent of the chart's width and a constant, exact at every width. Below the swap that is how it is drawn (a fractional `move`: its edges are anti-aliased, 27 px over at the phone's card). From the swap (the wide design, W = 398, where the reference was read) the same x is a percent of 398 and a whole `move`: the box lands on its pixel (the edges stay crisp), and is exact at 398 only, within about a pixel from 345 to 398
  const phone = { left: pct(frac * 100), dx: 10 + (1 - frac) * pl.margin.l - frac * pl.margin.r }
  const wide = { left: pct(((pl.margin.l + frac * (pl.wide - pl.margin.l - pl.margin.r)) / pl.wide) * 100), dx: 10 }
  const pos = (top: number, x: { left: ReturnType<typeof pct>; dx: number }) => { const whole = Math.floor(top); return { inset: { left: x.left, top: px(whole) }, move: { x: px(+x.dx.toFixed(3)), y: px(+(top - whole).toFixed(3)) } } }
  return { base: { position: 'absolute', width: px(w), ...pos(pl.top[1], phone) }, atWidth: [{ min: pl.swap, decl: pos(pl.top[0], wide) }] }
}

/** A box that places a panel (the only unique css of it) and shows it while `when` holds. */
const wrap = (id: string, place: Node['style'] & object, when: { state: string; is: string }, inner: Node): Node => ({ id, kind: 'box', name: 'Tooltip place', slot: {}, style: { ...place, base: { ...(place.base as object), hidden: true }, when: [{ ...when, decl: { hidden: false } }] }, children: [inner] })
export const HOVER_MAX = 30
export function hoverLayer(o: { id: string; n: number; mode: 'points' | 'bands'; tips: Tip[]; initial?: number; place: Place }): { columns: Node[]; panels: Node[]; state?: StateDecl[] } {
  if (o.n > HOVER_MAX) return { columns: [], panels: [] }
  const frac = (i: number) => (o.mode === 'points' ? i / Math.max(1, o.n - 1) : (i + 0.5) / o.n)
  const col = (i: number): Node['style'] & object => ({ base: { position: 'absolute', inset: { left: pct((100 * i) / o.n), top: px(0) }, width: pct(100 / o.n), height: pct(100) } })
  if (o.n <= 15) {
    const name = `${o.id}tip`
    const columns: Node[] = o.tips.map((_, i) => ({ id: `${o.id}h${i}`, kind: 'box', name: 'Hover', slot: {}, style: col(i), on: [{ on: 'hover', do: { set: name, to: `p${i}` } }] }))
    const panels: Node[] = o.tips.map((t, i) => wrap(`${o.id}w${i}`, at(frac(i), o.place, boxWidth(t)), { state: name, is: `p${i}` }, panel(`${o.id}p${i}`, t)))
    return { columns, panels, state: [{ name, values: ['none', ...o.tips.map((_, i) => `p${i}`)], initial: o.initial !== undefined && o.initial < o.n ? `p${o.initial}` : 'none' }] }
  }
  // 16 to 30 points: a state per point, the panel a child of its column (one level deeper, and a css rule of its own: not shared)
  return {
    columns: o.tips.map((t, i): Node => ({
      id: `${o.id}h${i}`,
      kind: 'box',
      name: 'Hover',
      slot: {},
      state: [{ name: `h${i}`, values: 'on-off', initial: 'off' }],
      style: col(i),
      on: [{ on: 'hover', do: { set: `h${i}`, to: 'on' } }],
      children: [{ ...panel(`${o.id}p${i}`, t), style: { base: { ...(panel('x', t).style!.base as object), position: 'absolute', inset: { left: pct(50), top: px(Math.floor(o.place.top[1])) }, move: { x: px(10), y: px(+(o.place.top[1] % 1).toFixed(3)) }, hidden: true }, when: [{ state: `h${i}`, is: 'on', decl: { hidden: false } }] } }],
    })),
    panels: [],
  }
}
