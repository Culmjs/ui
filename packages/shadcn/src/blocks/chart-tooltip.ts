import type { Color, Node, StateDecl } from '@culmjs/core'
import { c } from '../palette.ts'
import { iconNode, pct, px, text } from './chart-parts.ts'
import type { IconName } from './icon-shape.ts'

// ChartTooltipContent (ui/chart.tsx): `grid min-w-[8rem] gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl`, a label in font-medium and a row per series (an indicator, the name in muted-foreground, the value in font-mono font-medium). The panel is HTML; the hover is core states, kept in this one place (`hoverLayer`): the next core pack may open a layer on hover, and then only `hoverLayer` changes.

/** `icon`: the series' own icon in place of its indicator (ui/chart.tsx: `itemConfig.icon` wins over `hideIndicator`), 10 px, muted */
export type Row = { colour: Color; name: string; value: string; icon?: IconName }
/** `format`: a demo's own `formatter` (tooltip-formatter: the name over `min-w-[130px]` and the value with its `unit`; tooltip-advanced: a coloured square, the name, the value and unit, and under the last row a total with a rule over it); `width`: a `className` width on the panel (advanced: 180 px) */
export type Tip = { label?: string; rows: Row[]; indicator?: 'dot' | 'line' | 'dashed' | 'none'; format?: { kind: 'plain' | 'total'; unit: string; total?: string; totalLabel?: string }; width?: number }

// the value is `tabular-nums` in ui/chart.tsx and core has no style for it: the box is measured on untabulated digits (5.5 px at 12 px) and the ink is drawn on tabulated ones (7.23), so the value's box is its drawn width, 7.23 px a digit
const line = (id: string, words: string, base: Record<string, unknown>): Node => text(id, 'p', words, { size: 12, lineHeight: 1, margin: 0, nowrap: true, ...base })

/** One series' row: `flex w-full gap-2` of an indicator, the name (growing) and the value. A single series with an indicator other than the dot nests the label in the row, as ui/chart.tsx does (`nestLabel`). Flat (no inner row) so that a chart stays under core's 12 levels of nesting. */
function row(id: string, r: Row, o: { indicator: NonNullable<Tip['indicator']>; nest?: string; /** the panel is as wide as its words */ tight?: boolean }): Node {
  const dot = o.indicator === 'dot'
  const mark: Node[] = r.icon ? [iconNode(`${id}m`, r.icon, 10, c('muted-foreground'))] : o.indicator === 'none' ? [] : [{
    id: `${id}m`,
    kind: 'box',
    name: 'Indicator',
    slot: {},
    style: { base: { radius: 2, ...(dot ? { width: px(10), height: px(10), bg: r.colour } : o.indicator === 'line' ? { width: px(4), bg: r.colour } : { width: px(0), margin: [o.nest ? 2 : 0, 0, o.nest ? 2 : 0, 0], border: { width: 1.5, color: r.colour, style: 'dashed' } }) } },
  }]
  // nested: the label over the name, in one text of two runs (a column of two texts would be a level deeper). The lines stand 18 px apart, as shadcn's two 12 px lines and their 6 px gap do; the margin takes off the half gap over the first and under the last
  const name: Node = o.nest
    ? { id: `${id}n`, kind: 'text', name: 'Name', slot: {}, props: { level: 'p', runs: [{ text: o.nest, style: { weight: 500 } }, { br: true }, { text: r.name, style: { color: c('muted-foreground') } }] }, style: { base: { width: 'fill', size: 12, lineHeight: 18 / 12, nowrap: true, margin: [-3, 0, -3, 0] } } }
    : line(`${id}nm`, r.name, { color: c('muted-foreground'), width: 'fill' })
  return {
    id,
    kind: 'row',
    name: 'Row',
    slot: {},
    // shadcn's row has a gap after the indicator and none between the name and the value (`justify-between`): where the words set the panel's width, the gap is a box of its own (a margin would not follow a right-to-left page)
    style: { base: { width: 'fill', gap: o.tight ? 0 : 8, align: dot ? 'center' : 'stretch' }, phone: { direction: 'row' } },
    children: [...mark, ...(o.tight && mark.length ? [{ id: `${id}g`, kind: 'box', name: 'Gap', slot: {}, style: { base: { width: px(8), height: px(1) } } } as Node] : []), name, { id: `${id}n2`, kind: 'box', name: 'Value', slot: o.nest ? { align: 'end' } : {}, style: { base: { width: px(+(7.23 * r.value.length).toFixed(2)) } }, children: [line(`${id}n2t`, r.value, { weight: 500, font: 'sys:mono', color: c('foreground') })] }],
  }
}

/** The value and its unit (`flex items-baseline gap-0.5 font-mono`: the number medium, the unit normal and muted, 12 px each; text-xs's 16 px line). Two texts of the width their tabulated digits draw (7.23 px a character), in a row of its own width (a row shrinks what has none under the name): a panel inside the hover layer stays inside core's 12 levels of nesting only at three levels under it. */
const valueUnit = (id: string, value: string, unit: string): Node => ({
  id,
  kind: 'row',
  name: 'Value and unit',
  slot: {},
  style: { base: { align: 'baseline', gap: 2, width: px(+(7.23 * (value.length + unit.length) + 2).toFixed(2)) }, phone: { direction: 'row' } },
  children: [
    line(`${id}v`, value, { weight: 500, font: 'sys:mono', color: c('foreground'), lineHeight: 16 / 12, width: px(+(7.23 * value.length).toFixed(2)) }),
    // the unit is in the value's mono face too (`font-mono` on the wrapper; its own `font-normal`)
    line(`${id}u`, unit, { font: 'sys:mono', color: c('muted-foreground'), lineHeight: 16 / 12, width: px(+(7.23 * unit.length).toFixed(2)) }),
  ],
})

/** The rows of a demo's own formatter (`tip.format`). */
function formatted(id: string, tip: Tip): Node[] {
  const f = tip.format!
  const rows = tip.rows.map((r, i): Node => {
    // plain: `min-w-[130px]` over the name (muted) and the value; advanced: a square, the name (the tooltip's own colour: the demo sets none) and the value
    if (f.kind === 'plain') return { id: `${id}r${i}`, kind: 'row', name: 'Row', slot: {}, style: { base: { width: 'fill', minWidth: px(130), gap: 8, align: 'center' }, phone: { direction: 'row' } }, children: [line(`${id}n${i}`, r.name, { color: c('muted-foreground'), width: 'fill', lineHeight: 16 / 12 }), valueUnit(`${id}q${i}`, r.value, f.unit)] }
    return { id: `${id}r${i}`, kind: 'row', name: 'Row', slot: {}, style: { base: { width: 'fill', gap: 8, align: 'center' }, phone: { direction: 'row' } }, children: [{ id: `${id}m${i}`, kind: 'box', name: 'Indicator', slot: {}, style: { base: { radius: 2, width: px(10), height: px(10), bg: r.colour } } }, line(`${id}n${i}`, r.name, { width: 'fill', lineHeight: 16 / 12 }), valueUnit(`${id}q${i}`, r.value, f.unit)] }
  })
  if (f.total === undefined) return rows
  // the total wraps to a line of its own under the last row (`basis-full`, `mt-1.5 border-t pt-1.5`): 8 px of the wrap's gap and 6 of margin under the row, 6 of which the panel's own gap gives
  return [...rows, { id: `${id}tt`, kind: 'row', name: 'Total', slot: {}, style: { base: { width: 'fill', gap: 8, align: 'center', margin: [8, 0, 0, 0], padding: [6, 0, 0, 0], border: { width: 1, color: c('border'), sides: ['top'] } }, phone: { direction: 'row' } }, children: [line(`${id}tl`, f.totalLabel ?? 'Total', { weight: 500, width: 'fill', lineHeight: 16 / 12 }), valueUnit(`${id}tq`, f.total, f.unit)] }]
}

/** The widest a panel of the kit's own width may be: with the point at the middle of a 390 px phone's plot, turned or not, it stays inside the card. Longer names and numbers stand on two lines. */
const MAX_WIDTH = 160
// Advance widths of ASCII 32 to 126 in hundredths of a px: the panel's 12 px sans (system-ui, weight 400), read by script from the glyphs Chrome drew on macOS. A sum of them is within 0.3 px under the drawn string (kerning only narrows).
// shortcut: macOS's system font; another platform's sans may differ by a few px, so read its table too if one shows a value over its name
const GLYPHS = [338,373,573,756,756,1110,854,356,458,458,566,756,356,566,356,366,756,557,724,752,772,742,764,705,766,764,356,356,756,756,756,615,1102,809,789,859,872,715,687,896,891,321,646,790,681,1049,891,926,762,926,784,765,761,885,809,1161,814,786,794,458,366,458,756,656,600,662,737,671,737,686,434,731,706,296,296,652,304,1044,700,709,732,731,468,617,436,700,650,929,629,652,647,458,311,458,756]
const sansWidth = (s: string): number => [...s.normalize('NFD').replace(/\p{M}/gu, '')].reduce((a, ch) => a + (GLYPHS[ch.charCodeAt(0) - 32] ?? (/\p{Extended_Pictographic}/u.test(ch) ? 1600 : /[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/.test(ch) ? 1200 : 950)), 0) / 100
/** What the panel's words take as they are drawn, with its 10 px padding and 1 px border a side: the values are mono, 7.23 px a character; a label is medium (3% wider). */
const drawnWidth = (t: Tip): number => {
  const indicator = t.indicator ?? 'dot'
  const rows = t.rows.map((r) => {
    if (t.format) return t.format.kind === 'total' ? 10 + 8 + sansWidth(r.name) + 8 + 7.23 * (r.value.length + t.format.unit.length) + 2 : Math.max(130, sansWidth(r.name) + 8 + 7.23 * (r.value.length + t.format.unit.length) + 2)
    const mark = r.icon ? 10 : indicator === 'none' ? undefined : indicator === 'dot' ? 10 : indicator === 'line' ? 4 : 3
    const nest = t.rows.length === 1 && indicator !== 'dot' && t.label ? sansWidth(t.label) * 1.03 : 0
    return (mark === undefined ? 0 : mark + 8) + Math.max(nest, sansWidth(r.name)) + 7.23 * r.value.length
  })
  return 22 + Math.max(t.label ? sansWidth(t.label) * 1.03 : 0, ...rows)
}
/** The widest the panel may be drawn: the kit's own, or a demo's own width. */
const limit = (t: Tip) => Math.max(MAX_WIDTH, t.width ?? 0)
/** Only words that do not fit stand on two lines (half a px: a text that reaches that far shows nothing). */
const tooWide = (t: Tip) => drawnWidth(t) > limit(t) + 0.5
/** Whether the words, not the 128 px minimum, set the width of a panel of the plain rows: under that the value stands apart from the name whatever the gap. */
const tight = (t: Tip) => !t.format && drawnWidth(t) + 8 > 128
/** A row of a panel that is too wide for one line: the indicator, and the name over the value in one text that wraps. */
function stacked(id: string, r: Row, value: string): Node {
  return {
    id,
    kind: 'row',
    name: 'Row',
    slot: {},
    style: { base: { width: 'fill', gap: 8, align: 'stretch' }, phone: { direction: 'row' } },
    children: [
      { id: `${id}m`, kind: 'box', name: 'Indicator', slot: {}, style: { base: { radius: 2, width: px(4), bg: r.colour } } },
      { id: `${id}n`, kind: 'text', name: 'Name', slot: {}, props: { level: 'p', runs: [{ text: r.name, style: { color: c('muted-foreground') } }, { br: true }, { text: value, style: { weight: 500 } }] }, style: { base: { width: 'fill', size: 12, lineHeight: 15 / 12, margin: 0 } } },
    ],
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
        width: tip.width ? px(tip.width) : tooWide(tip) ? px(MAX_WIDTH) : 'fit',
        minWidth: px(128),
        padding: [6, 10, 6, 10],
        gap: 6,
        radius: 10,
        border: { width: 1, color: { style: 'shadcn-border', alpha: 0.5 } },
        bg: c('background'),
        shadow: [{ x: 0, y: 20, blur: 25, spread: -5, color: '#0000001a' }, { x: 0, y: 8, blur: 10, spread: -6, color: '#0000001a' }],
      },
    },
    children: tooWide(tip)
      ? [
          ...(tip.label ? [text(`${id}t`, 'p', tip.label, { size: 12, lineHeight: 16 / 12, weight: 500, margin: 0 })] : []),
          ...tip.rows.map((r, i) => stacked(`${id}r${i}`, r, `${r.value}${tip.format ? tip.format.unit : ''}`)),
          ...(tip.format?.kind === 'total' ? [text(`${id}tl`, 'p', `${tip.format.totalLabel ?? 'Total'}: ${tip.format.total}${tip.format.unit}`, { size: 12, lineHeight: 16 / 12, weight: 500, margin: 0 })] : []),
        ]
      : tip.format
      ? formatted(id, tip)
      : [
          ...(tip.label && !nest ? [line(`${id}t`, tip.label, { weight: 500, lineHeight: 16 / 12 })] : []),
          ...tip.rows.map((r, i) => row(`${id}r${i}`, r, { indicator, ...(nest ? { nest: tip.label } : {}), ...(tight(tip) ? { tight: true } : {}) })),
        ],
  }
}

/** Where recharts puts a tooltip: 10 px right of the active point or band, and `top` px down the chart box (read at the two widths the references were captured at: wide, phone; 38.5 and 8.5 for a tooltip with a label, 124.5 and 30.5 without; the rule between is not read: recharts places it from the pointer). It is a child of the chart box (one level less than the plot's overlay: a chart stays inside core's 12 levels of nesting in a page): its x is a percent of the chart's width drawn at the wide design, which is within a few pixels of the plot's at any other width. `move` follows no reading direction; the fractional y is a `move` (an inset snaps to a pixel). */
export type Place = { top: [number, number]; swap: number; /** the chart's content width at the wide design, and the plot's margins */ wide: number; margin: { l: number; r: number; t: number } }
type Spot = { top: [number, number]; /** px x of the unturned panel from `left` */ dx: (wide: boolean) => number; left: (wide: boolean) => ReturnType<typeof pct> }
/** A panel's position as a style: the phone's, the wide design's, and whether it turns left. `top` is its own `top` (fractional y is a `move`). A turned panel is placed by its right edge (its own width back, then `10 - dx` more), so that its width fits its words whatever font draws them. */
function turning(spot: Spot, f: number, tipW: number | undefined, pl: Place): { base: Record<string, unknown>; atWidth: { min: number; decl: Record<string, unknown> }[] } {
  // two kinds of column, because core writes a whole class for each distinct style (a turning panel is 0.3 KB of css a chart type, a third kind 0.5, and three chart types on a page are within 1 KB of the ceiling): the columns in the first half of the plot keep their panel on the right (at 250 px of content, a 300 px card, the panel of the column at 0.42 ends inside the card), the others turn at every width. recharts turns a panel only where it would pass the plot's edge (read live: the last column of six at 1,230 px, the last three at 340); from the middle on the kit also turns where recharts does not, at the widths in between (gap chart-tooltip-turn). A panel is inside its card at every width.
  const flips = f >= 0.5
  const pos = (st: { wide: boolean; flip: boolean }) => { const top = spot.top[st.wide ? 0 : 1]; const whole = Math.floor(top); const dx = +spot.dx(st.wide).toFixed(3); return { top: px(whole), left: spot.left(st.wide), x: st.flip ? pct(-100) : px(dx), y: px(+(top - whole).toFixed(3)), back: st.flip ? +(dx - 20).toFixed(3) : 0 } }
  // the base is the unturned panel, the one class every column shares; a turned panel is a layer from the narrowest width (120 px), so the whole panel's class is not written again for it
  const bps = [...new Set([...(flips ? [120] : []), pl.swap])].sort((a, b) => a - b)
  const p0 = pos({ wide: false, flip: false })
  let q = p0
  const layers = bps.map((min) => {
    const p = pos({ wide: min >= pl.swap, flip: flips })
    const decl: Record<string, unknown> = {
      ...(p.top.n !== q.top.n || p.left.n !== q.left.n ? { inset: { ...(p.left.n !== q.left.n ? { left: p.left } : {}), ...(p.top.n !== q.top.n ? { top: p.top } : {}) } } : {}),
      ...(p.x.n !== q.x.n || p.x.unit !== q.x.unit || p.y.n !== q.y.n ? { move: { x: p.x, y: p.y } } : {}),
      ...(p.back !== q.back ? { margin: [0, 0, 0, p.back] } : {}),
    }
    q = p
    return { min, decl }
  })
  return { base: { inset: { left: p0.left, top: p0.top }, move: { x: p0.x, y: p0.y }, ...(tipW ? { width: px(tipW) } : {}) }, atWidth: layers.filter((l) => Object.keys(l.decl).length) }
}

const at = (frac: number, pl: Place, tip: Tip): Node['style'] & object => {
  // x = margin.l + frac * (W - margin.l - margin.r) = frac * W + [(1 - frac) * margin.l - frac * margin.r]: a percent of the chart's width and a constant, exact at every width. Below the swap that is how it is drawn (a fractional `move`: its edges are anti-aliased, 27 px over at the phone's card). From the swap (the wide design, W = 398, where the reference was read) the same x is a percent of 398 and a whole `move`: the box lands on its pixel (the edges stay crisp), and is exact at 398 only, within about a pixel from 345 to 398
  const phone = { left: pct(frac * 100), dx: 10 + (1 - frac) * pl.margin.l - frac * pl.margin.r }
  const wide = { left: pct(((pl.margin.l + frac * (pl.wide - pl.margin.l - pl.margin.r)) / pl.wide) * 100), dx: 10 }
  const t = turning({ top: pl.top, dx: (isWide) => (isWide ? wide.dx : phone.dx), left: (isWide) => (isWide ? wide.left : phone.left) }, frac, tip.width, pl)
  return { base: { position: 'absolute', ...t.base }, atWidth: t.atWidth }
}

export const HOVER_MAX = 30

/** The hover layer: `columns` is one row of equal columns over the plot (a band's own width; for points the row reaches half a column past each edge, so each column is centred on its point), each holding the panel that its pointer opens: the columns are one css class, the panels another, whatever the point. A column holds the state `hv` (on while the pointer is over it; every column names it alike, so the rule that shows a panel is one rule). A chart with a `defaultIndex` shows that point's tooltip until the pointer enters the plot (the state `idle` of the chart box, `floating`). */
export function hoverLayer(o: { id: string; n: number; mode: 'points' | 'bands'; tips: Tip[]; initial?: number; place: Place; /** recharts' cursor band */ cursor?: boolean; /** a look for right-to-left pages: the panel is placed by the page's direction, so it opens into the plot from either side */ logical?: boolean }): { columns: Node[]; floating: Node[]; state?: StateDecl[] } {
  if (o.n > HOVER_MAX) return { columns: [], floating: [] }
  const t = o.place.margin.t
  const fOf = (i: number) => (o.mode === 'points' ? i / Math.max(1, o.n - 1) : (i + 0.5) / o.n)
  const shown = (i: number): Node => {
    const p = panel(`${o.id}p${i}`, o.tips[i])
    const t2 = turning({ top: [o.place.top[0] - t, o.place.top[1] - t], dx: () => 10, left: () => pct(50) }, fOf(i), o.tips[i].width, o.place)
    const base = { ...(p.style!.base as object), position: 'absolute' as const, ...t2.base, hidden: true }
    return { ...p, style: { base, ...(t2.atWidth.length ? { atWidth: t2.atWidth } : {}), when: [{ state: 'hv', is: 'on', decl: { hidden: false } }] } } as Node
  }
  // placed by flex alignment and margin, which follow the page's direction where an `inset` or a `move` does not: the columns of the first half open their panel toward the end of the line, the rest toward its start
  const aligned = (i: number): Node => {
    const p = panel(`${o.id}p${i}`, o.tips[i])
    const end = fOf(i) >= 0.5
    const [phone, wide] = [24, 45].map((n): [number, number, number, number] => [0, end ? n : 0, 0, end ? 0 : n])
    const w = o.tips[i].width
    return {
      id: `${o.id}w${i}`,
      kind: 'column',
      name: 'Tooltip place',
      slot: {},
      style: { base: { position: 'absolute', inset: { left: px(0), right: px(0), top: px(Math.floor(o.place.top[1] - t)) }, align: end ? 'end' : 'start', hidden: true }, atWidth: [{ min: o.place.swap, decl: { inset: { top: px(Math.floor(o.place.top[0] - t)) } } }], when: [{ state: 'hv', is: 'on', decl: { hidden: false } }] } as never,
      children: [{ ...p, style: { base: { ...(p.style!.base as object), margin: phone, ...(w ? { width: px(w), minWidth: px(w) } : {}) }, atWidth: [{ min: o.place.swap, decl: { margin: wide } }] } } as Node],
    }
  }
  const half = o.mode === 'points' ? 50 / Math.max(1, o.n - 1) : 0
  const row: Node = {
    id: `${o.id}rw`,
    kind: 'row',
    name: 'Hover columns',
    slot: {},
    // `z: 0` makes the row a layer of its own, so a line's dot can be below the panels and still over the lines (chart-cartesian.ts). On every line and area chart, dots or none: they then still share one rule (on the dotted ones alone it is a second copy of it, about 100 B on a mixed page)
    style: { phone: { direction: 'row' }, base: { position: 'absolute', inset: { left: pct(-half), right: pct(-half), top: px(0), bottom: px(0) }, ...(o.mode === 'points' ? { z: 0 } : {}) } },
    children: o.tips.map((_, i): Node => ({
      id: `${o.id}h${i}`,
      kind: 'box',
      name: 'Hover',
      slot: {},
      state: [{ name: 'hv', values: 'on-off', initial: 'off' }],
      style: { base: { position: 'relative', width: 'fill', height: pct(100) } },
      on: [{ on: 'hover', do: { set: 'hv', to: 'on' } }, ...(o.initial !== undefined && o.initial < o.n ? [{ on: 'hover' as const, do: { set: 'idle', to: 'off' } }] : [])],
      // under the grid and the bars, over the card: the chart box is a layer of its own (`z: 0`, chart-cartesian.ts)
      children: [...(o.cursor ? [{ id: `${o.id}c${i}`, kind: 'box', name: 'Cursor', slot: {}, style: { base: { position: 'absolute', z: -1, inset: { left: px(0), top: px(0), right: px(0), bottom: px(0) }, bg: c('muted'), hidden: true }, when: [{ state: 'hv', is: 'on', decl: { hidden: false } }] } } as Node] : []), o.logical ? aligned(i) : shown(i),
        // on top of every panel, so that the pointer is always over the column it is in: a panel lies over its neighbours
        { id: `${o.id}x${i}`, kind: 'box', name: 'Hit area', slot: {}, style: { base: { position: 'absolute', z: 1, inset: { left: px(0), top: px(0), right: px(0), bottom: px(0) } } } } as Node],
    })),
  }
  if (o.initial === undefined || o.initial >= o.n) return { columns: [row], floating: [] }
  // the default tooltip: placed by its own css (one box), shown until a pointer is over the plot
  const d = o.initial
  const frac = o.mode === 'points' ? d / Math.max(1, o.n - 1) : (d + 0.5) / o.n
  const place = at(frac, o.place, o.tips[d])
  const own = panel(`${o.id}d`, o.tips[d])
  const floating = { ...own, style: { base: { ...(own.style!.base as object), ...(place.base as object), hidden: true }, atWidth: place.atWidth, when: [{ state: 'idle', is: 'on', decl: { hidden: false } }] } } as Node
  return { columns: [row], floating: [floating], state: [{ name: 'idle', values: 'on-off', initial: 'on' }] }
}
