import type { Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { cardValues } from '../styles/card.ts'
import { cartesian } from './chart-cartesian.ts'
import type { ChartData } from './chart-data.ts'
import { bars, lineDots, type Prim } from './chart-geometry.ts'
import { CLIP, dataNode, dataTable, describe, px, text } from './chart-parts.ts'

// chart-bar-interactive (round 7): a card whose two header buttons choose which series the 91 bars draw. shadcn's card is `py-0`, a header of the title and two buttons (`data-active` fills one with bg-muted/50), and a 250 px chart with no hover tooltip on the bars here (gap chart-hover-long) and no radius. The kit draws each series once, in a panel of core's tabs: the buttons are the tab list (role tablist, each tab named by its series, `aria-selected` for the one chosen, the arrow keys move between them), the panels are hidden but for the chosen one, and the panel that is shown plays recharts' rise again (a CSS animation starts when its box stops being `display: none`).

/** The width of each printable ASCII character at 12 px in Geist, the face the site draws its axis in (read live): recharts thins the x labels by the width of their text. */
const CHAR_W = [3,2.5562,4.1523,5.7367,7.5484,9.6242,7.4406,2.1367,3.2883,3.2883,5.1602,6.6961,2.4125,5.0281,2.4125,4.5523,8.0703,4.1523,7.4281,7.3563,7.3805,7.5125,7.1164,6.5164,7.2484,7.1164,3.5641,3.5641,6.5281,6.4805,6.5281,6.7086,10.8727,8.0164,8.0695,8.4367,8.4648,7.1227,6.8523,8.4,8.3281,3.0125,6.8227,7.4523,6.6188,10.2961,8.6883,8.8688,7.5727,8.7961,8.0641,7.6805,6.7383,8.2688,7.8906,11.2266,7.2727,7.1406,6.5281,4.1641,4.2523,4.1641,5.1125,6.6844,2.9766,6.6125,7.0266,6.4383,7.0266,6.6188,3.7961,7.0141,6.9039,2.7,3.0063,6.5102,3.0906,10.2961,6.7445,6.7625,7.0266,7.0266,4.0922,6.1266,3.9422,6.9,6.432,9.8281,6.5641,6.4445,6.2617,4.6688,3.1688,4.6688,6.2766]
/** The measured width of the axis labels of the demo's own dates (Mar 31 to Jun 29): the sum of the characters is a fraction of a px off (kerning), enough to move a label in or out. */
const MEASURED: Record<string, number> = {'Mar 31':36.48,'Apr 1':26.95,'Apr 2':29.78,'Apr 3':29.7,'Apr 4':29.73,'Apr 5':29.86,'Apr 6':29.47,'Apr 7':28.64,'Apr 8':29.59,'Apr 9':29.47,'Apr 10':34.8,'Apr 11':31.09,'Apr 12':34.27,'Apr 13':34.31,'Apr 14':34.09,'Apr 15':34.47,'Apr 16':33.95,'Apr 17':33,'Apr 18':33.97,'Apr 19':34.08,'Apr 20':37.73,'Apr 21':34.27,'Apr 22':37.2,'Apr 23':36.89,'Apr 24':36.69,'Apr 25':37.3,'Apr 26':36.89,'Apr 27':35.7,'Apr 28':37.03,'Apr 29':36.89,'Apr 30':37.66,'May 1':30.78,'May 2':33.61,'May 3':33.53,'May 4':33.56,'May 5':33.69,'May 6':33.3,'May 7':32.47,'May 8':33.42,'May 9':33.3,'May 10':38.62,'May 11':34.92,'May 12':38.09,'May 13':38.14,'May 14':37.92,'May 15':38.3,'May 16':37.78,'May 17':36.83,'May 18':37.8,'May 19':37.91,'May 20':41.56,'May 21':38.09,'May 22':41.03,'May 23':40.72,'May 24':40.5,'May 25':41.12,'May 26':40.72,'May 27':39.53,'May 28':40.86,'May 29':40.72,'May 30':41.48,'May 31':38.14,'Jun 1':28.66,'Jun 2':31.47,'Jun 3':31.41,'Jun 4':31.42,'Jun 5':31.56,'Jun 6':31.16,'Jun 7':30.33,'Jun 8':31.3,'Jun 9':31.16,'Jun 10':36.48,'Jun 11':32.78,'Jun 12':35.95,'Jun 13':36,'Jun 14':35.8,'Jun 15':36.16,'Jun 16':35.64,'Jun 17':34.7,'Jun 18':35.66,'Jun 19':35.77,'Jun 20':39.42,'Jun 21':35.95,'Jun 22':38.91,'Jun 23':38.59,'Jun 24':38.38,'Jun 25':38.98,'Jun 26':38.59,'Jun 27':37.41,'Jun 28':38.72,'Jun 29':38.59}
export const textWidth = (s: string): number => MEASURED[s] ?? [...s].reduce((a, ch) => a + (CHAR_W[ch.charCodeAt(0) - 32] ?? 7.5), 0)

/** A date as typed: 2024-04-01 is Apr 1. (shadcn's captures show March 31 for it because the capture ran in New York, where `new Date('2024-04-01')` is the evening before; the demo's rows are typed here one day earlier, 2024-03-31 to 2024-06-29, so that the reference shows what is typed.) Anything else as typed. */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** Whether the rows' ISO dates span more than one year: the axis then says the year. */
export const years = (labels: string[]): boolean => new Set(labels.filter((l) => /^\d{4}-\d{2}-\d{2}$/.test(l)).map((l) => l.slice(0, 4))).size > 1
export const dayLabel = (l: string, year = false): string => {
  const t = /^\d{4}-\d{2}-\d{2}$/.test(l) ? Date.parse(`${l}T00:00:00Z`) : NaN
  if (!Number.isFinite(t)) return l
  const d = new Date(t)
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}${year ? `, ${d.getUTCFullYear()}` : ''}`
}

export type Kind = 'bar' | 'line'
const MARGIN = { t: 0, r: 12, b: 0, l: 12 }
export const HEIGHT = 250
/** The chart widths the bars are drawn at (a viewport of 390, 834 and 1280 px less the card's padding and border): a bar is a whole number of px wide in recharts (`floor(0.8 * band)`), so each drawing is exact at its own width and within a pixel of the bar's width in between. */
const DESIGNS = [372, 784, 1230]
/** A curve is drawn at five widths (a stretched stroke is as thick as the stretch makes it: 20% from 2 px at the cuts), and shown between the geometric means of neighbours. */
const LINE_DESIGNS = [372, 520, 784, 1000, 1230]
const lineCuts = LINE_DESIGNS.slice(1).map((d, k) => Math.round(Math.sqrt(d * LINE_DESIGNS[k])))
/** The chart widths where the x labels change row (a set of labels is right at the width it was computed at, and a sparser one for the widths above it). */
export const LABEL_AT = [282, 372, 462, 590, 784, 1050, 1230]

/** The labels recharts draws on the x axis (`preserveEnd`, minTickGap 32), read back from its source and checked against 13 widths captured live (`interactive-widths.json`): from the last label back, a label is kept when its text lies inside the chart and 32 px clear of the one kept after it; the last is moved in off the chart's edge. */
export function keptLabels(labels: string[], chartW: number, mode: Kind = 'bar', margin = MARGIN.l): { keep: number[]; shift: number } {
  const n = labels.length
  // a bar's label is centred on its band, a line's on its point (the first on the plot's left edge, the last on its right)
  const band = (chartW - 2 * margin) / (mode === 'line' ? Math.max(1, n - 1) : n)
  let end = chartW
  let shift = 0
  const keep: number[] = []
  for (let i = n - 1; i >= 0; i--) {
    const size = textWidth(labels[i])
    let at = margin + band * (mode === 'line' ? i : i + 0.5)
    if (i === n - 1 && at + size / 2 > end) { shift = at + size / 2 - end; at -= shift }
    if (at - size / 2 >= 0 && at + size / 2 <= end) { keep.unshift(i); end = at - size / 2 - 32 }
  }
  return { keep, shift }
}

/** Where one drawing hands over to the next: the first chart width from which the next design's bars are nearer recharts' (whole-pixel) width than this one's, for good. */
function cuts(n: number): number[] {
  const bar = (w: number) => Math.max(1, Math.floor((0.8 * (w - 24)) / n))
  const miss = (w: number, d: number) => Math.abs((bar(d) * (w - 24)) / (d - 24) - bar(w))
  return DESIGNS.slice(1).map((next, k) => { let w = next; while (w > DESIGNS[k] && miss(w - 1, next) <= miss(w - 1, DESIGNS[k])) w--; return w })
}

const flat = (draw: (c: { w: number; h: number; margin: { t: number; r: number; b: number; l: number } }) => Prim[]) => (w: number, h: number) => draw({ w, h: h + 30, margin: { t: 0, r: 0, b: 0, l: 0 } })

const BORDER = { width: 1, color: c('border') }
const MUTED_50 = { style: 'shadcn-muted', alpha: 0.5 }
/** `sm:` (640 px) of the viewport is the card's width; a container query reads the card's content box, 2 px less (its border) */
const SM = 638
/** The header's two buttons: a column of the series' name over its total (`flex-col justify-center gap-1`, text-xs and text-lg leading-none font-bold, 30 px from `sm`), a core tab laid over it (`label` is the name: the tab is the first line, the total is the cell's own text under it). */
function cell(k: number, name: string, total: string): Node {
  const pad = (py: number, px_: number): [number, number, number, number] => [py, px_, py, px_]
  const own = `t${k + 1}`
  return {
    id: `cell${k}`,
    kind: 'column',
    name: `${name} total`,
    slot: {},
    style: {
      base: { position: 'relative', width: 'fill', justify: 'center', align: 'start', padding: [16 + 16 + 4, 24, 16, 24], borderTop: BORDER, ...(k ? { borderLeft: BORDER } : {}) },
      atWidth: [{ min: SM, decl: { width: 'fit', padding: [24 + 16 + 4, 32, 24, 32], borderTop: { ...BORDER, width: 0 }, borderLeft: BORDER } }],
      when: [{ state: 'tab', is: own, decl: { bg: MUTED_50 } }],
    },
    children: [
      { ...text(`tot${k}`, 'p', total, { size: 18, lineHeight: 1, weight: 700, margin: 0, nowrap: true }), style: { base: { size: 18, lineHeight: 1, weight: 700, margin: 0, nowrap: true }, atWidth: [{ min: SM, decl: { size: 30 } }] } } as Node,
      {
        id: own,
        kind: 'button',
        name: `${name} tab`,
        slot: {},
        props: { label: name, tabs: 'tab' },
        on: [{ on: 'click', do: { set: 'tab', to: own } }],
        style: {
          base: { position: 'absolute', inset: { left: px(0), top: px(0), right: px(0), bottom: px(0) }, align: 'start', justify: 'start', padding: pad(16, 24), size: 12, lineHeight: 16 / 12, weight: 400, color: c('muted-foreground'), nowrap: true },
          atWidth: [{ min: SM, decl: { padding: pad(24, 32) } }],
          focus: { outline: { color: c('ring'), width: 2, offset: -2 } },
        },
      },
    ],
  } as Node
}

/** The card. `names`: the series' (the buttons); `active`: the one chosen at first. The title and description are the settings' (`title`, `description`). */
export function interactiveCard(o: { kind?: Kind; title: string; description: string; names: string[]; d: ChartData; text: string; tableHidden: boolean; active: number }): Node {
  const v = cardValues['new-york']
  const kind = o.kind ?? 'bar'
  const line = kind === 'line'
  // one value a line is a chart of one series: the other draws nothing (the parser pads rows, not series)
  const d: ChartData = { labels: o.d.labels, values: [0, 1].map((k) => o.d.values[k] ?? o.d.labels.map(() => 0)) }
  const labels = d.labels.map((l) => dayLabel(l, years(d.labels)))
  const n = labels.length
  const name = describe(line ? 'Line chart' : 'Bar chart', o.names, d)
  const rows = LABEL_AT.map((w, k) => ({ at: w, ...keptLabels(labels, w, kind), from: k ? LABEL_AT[k] : undefined, to: k < LABEL_AT.length - 1 ? LABEL_AT[k + 1] : undefined }))
  const chart = cartesian({
    id: 'plot',
    margin: MARGIN,
    mode: line ? 'points' : 'bands',
    labels,
    tickMargin: 8,
    name,
    how: line ? 'reveal' : 'rise',
    fixed: HEIGHT,
    gridCuts: [0, 0],
    designs: line ? { widths: LINE_DESIGNS, cuts: lineCuts } : { widths: DESIGNS, cuts: cuts(n) },
    labelRows: rows.map((r) => ({ from: r.from, to: r.to, keep: r.keep, shift: r.shift })),
    panels: d.values.map((vs, k) => ({ tab: `t${k + 1}`, ...(line ? { strokes: flat((cc) => lineDots(cc, { labels, values: [vs] }, 8, { curve: 'monotone', dots: false }).filter((p) => p.t === 'path').map((p) => ({ ...p, stroke: { series: k } }) as Prim)) } : { bars: flat((cc) => bars(cc, { labels, values: [vs] }, { radius: 0, grid: false, noAxis: true, pointSeries: labels.map(() => (k ? 0 : 1)) }) .filter((p) => p.t === 'path')) }) })),
  })
  const total = (k: number) => d.values[k].reduce((a, x) => a + x, 0).toLocaleString('en-US')
  const left: Node = {
    id: 'left',
    kind: 'column',
    name: 'Title',
    slot: { grow: 1 },
    style: { base: { gap: 4, justify: 'center', padding: line ? [0, 24, 12, 24] : [16, 24, 12, 24] }, atWidth: [{ min: SM, decl: { padding: [0, 24, 0, 24] } }] },
    children: [text('title', 'h3', o.title, { size: v.title.size, weight: v.title.weight, lineHeight: v.title.lineHeight, margin: 0 }), text('description', 'p', o.description, { size: 14, lineHeight: 20 / 14, color: c('muted-foreground'), margin: 0 })],
  }
  const list: Node = {
    id: 'list',
    kind: 'row',
    name: 'Series',
    slot: {},
    props: { tabs: 'list' },
    style: { phone: { direction: 'row' }, base: { direction: 'row', width: 'fill' }, atWidth: [{ min: SM, decl: { width: 'fit' } }] },
    children: [0, 1].map((k) => cell(k, o.names[k], total(k))),
  }
  const head: Node = {
    id: 'head',
    kind: 'column',
    name: 'Head',
    slot: {},
    style: { base: { gap: 8, align: 'stretch', borderBottom: BORDER, ...(line ? { margin: [16, 0, 0, 0] as [number, number, number, number] } : {}) }, atWidth: [{ min: SM, decl: { direction: 'row', ...(line ? { margin: [0, 0, 0, 0] as [number, number, number, number] } : {}) } }] },
    children: [left, list],
  }
  const content: Node = {
    id: 'content',
    kind: 'column',
    name: 'Chart',
    slot: {},
    style: { base: { padding: [0, 8, line ? 16 : 0, 8] }, atWidth: [{ min: SM, decl: { padding: [24, 24, 24, 24] } }] },
    children: [chart],
  }
  return {
    id: 'root',
    kind: 'column',
    name: 'Chart card',
    slot: { grow: 1 }, // a row's card keeps its width from the row (queryWidth needs a width that is not its content's)
    state: [{ name: 'tab', values: ['t1', 't2'], initial: `t${o.active + 1}` }, ...(line ? [CLIP.state] : [])],
    style: { ...(line ? { when: [CLIP.when] } : {}), base: { width: 'fill', gap: v.gap, radius: v.radius, border: BORDER, bg: c('card'), color: c('card-foreground'), shadow: { style: 'shadcn-shadow-sm' }, queryWidth: true } },
    children: [head, content, dataNode(o.text), dataTable(d, o.names, o.tableHidden)],
  }
}

export const INTERACTIVE_DATA = '2024-03-31,222,150\n2024-04-01,97,180\n2024-04-02,167,120\n2024-04-03,242,260\n2024-04-04,373,290\n2024-04-05,301,340\n2024-04-06,245,180\n2024-04-07,409,320\n2024-04-08,59,110\n2024-04-09,261,190\n2024-04-10,327,350\n2024-04-11,292,210\n2024-04-12,342,380\n2024-04-13,137,220\n2024-04-14,120,170\n2024-04-15,138,190\n2024-04-16,446,360\n2024-04-17,364,410\n2024-04-18,243,180\n2024-04-19,89,150\n2024-04-20,137,200\n2024-04-21,224,170\n2024-04-22,138,230\n2024-04-23,387,290\n2024-04-24,215,250\n2024-04-25,75,130\n2024-04-26,383,420\n2024-04-27,122,180\n2024-04-28,315,240\n2024-04-29,454,380\n2024-04-30,165,220\n2024-05-01,293,310\n2024-05-02,247,190\n2024-05-03,385,420\n2024-05-04,481,390\n2024-05-05,498,520\n2024-05-06,388,300\n2024-05-07,149,210\n2024-05-08,227,180\n2024-05-09,293,330\n2024-05-10,335,270\n2024-05-11,197,240\n2024-05-12,197,160\n2024-05-13,448,490\n2024-05-14,473,380\n2024-05-15,338,400\n2024-05-16,499,420\n2024-05-17,315,350\n2024-05-18,235,180\n2024-05-19,177,230\n2024-05-20,82,140\n2024-05-21,81,120\n2024-05-22,252,290\n2024-05-23,294,220\n2024-05-24,201,250\n2024-05-25,213,170\n2024-05-26,420,460\n2024-05-27,233,190\n2024-05-28,78,130\n2024-05-29,340,280\n2024-05-30,178,230\n2024-05-31,178,200\n2024-06-01,470,410\n2024-06-02,103,160\n2024-06-03,439,380\n2024-06-04,88,140\n2024-06-05,294,250\n2024-06-06,323,370\n2024-06-07,385,320\n2024-06-08,438,480\n2024-06-09,155,200\n2024-06-10,92,150\n2024-06-11,492,420\n2024-06-12,81,130\n2024-06-13,426,380\n2024-06-14,307,350\n2024-06-15,371,310\n2024-06-16,475,520\n2024-06-17,107,170\n2024-06-18,341,290\n2024-06-19,408,450\n2024-06-20,169,210\n2024-06-21,317,270\n2024-06-22,480,530\n2024-06-23,132,180\n2024-06-24,141,190\n2024-06-25,434,380\n2024-06-26,448,490\n2024-06-27,149,200\n2024-06-28,103,160\n2024-06-29,446,400'

/** The ids of the axis labels' texts as inserted (what `check` names in its findings: chart-allows.ts): `plot` + the row + `t` + the label's index. */
export const labelTextIds = (kind: Kind = 'bar'): string[] => {
  const labels = INTERACTIVE_DATA.split('\n').map((l) => dayLabel(l.split(',')[0]))
  return LABEL_AT.flatMap((w, k) => keptLabels(labels, w, kind).keep.map((i) => `plot${k}t${i}`)).sort()
}
