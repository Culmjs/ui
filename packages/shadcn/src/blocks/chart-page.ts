import type { Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { CHART, px, text } from './chart-parts.ts'
import { panel, type Tip } from './chart-tooltip.ts'

// The `chart` page's `chart-tooltip` preview: not a chart but four tooltip panels with their parts named by hand-drawn arrows (positions, sizes and paths read from the live page: a 448 px grid of two columns, cells 224 x 137).

/** The arrows, as the live page's svgs draw them (`viewBox` and path). */
const LABEL_ARROW = 'M173.928 21.13C115.811 44.938 58.751 45.773 0 26.141c4.227-4.386 7.82-2.715 10.567-1.88 21.133 5.64 42.9 6.266 64.457 7.101 31.066 1.253 60.441-5.848 89.183-17.335 1.268-.418 2.325-1.253 4.861-2.924-14.582-2.924-29.165 2.089-41.845-3.76.212-.835.212-1.879.423-2.714 9.51-.627 19.231-1.253 28.742-2.089 9.51-.835 18.808-1.88 28.318-2.506 6.974-.418 9.933 2.924 7.397 9.19-3.17 8.145-7.608 15.664-11.623 23.391-.423.836-1.057 1.88-1.902 2.298-2.325.835-4.65 1.044-7.186 1.67-.422-2.088-1.479-4.386-1.268-6.265.423-2.506 1.902-4.595 3.804-9.19Z'
const NAME_ARROW = 'M0 2.65c6.15-4.024 12.299-2.753 17.812-.847a115.56 115.56 0 0 1 21.84 10.59C70.4 32.727 88.849 61.744 96.483 97.54c1.908 9.108 2.544 18.639 3.817 29.017 8.481-4.871 12.934-14.402 21.416-19.909 1.061 4.236-1.06 6.989-2.756 9.319-6.998 9.531-14.207 19.062-21.63 28.382-3.604 4.448-6.36 4.871-10.177 1.059-8.058-7.837-12.935-17.368-14.42-28.382 0-.424.636-1.059 1.485-2.118 9.118 2.33 6.997 13.979 14.843 18.215 3.393-14.614.848-28.593-2.969-42.149-4.029-14.19-9.33-27.746-17.812-39.82-8.27-11.86-18.66-21.392-30.11-30.287C26.93 11.758 14.207 6.039 0 2.65Z'
const INDICATOR_ARROW = 'M20.187 175c-4.439-2.109-7.186-2.531-8.032-4.008-3.17-5.484-6.763-10.968-8.454-17.084-5.073-16.242-4.439-32.694-1.057-49.146 5.707-28.053 18.388-52.942 34.24-76.565 1.692-2.531 3.171-5.063 4.862-7.805 0-.21-.211-.632-.634-1.265-4.65 1.265-9.511 2.53-14.161 3.585-2.537.422-5.496.422-8.032-.421-1.48-.422-3.593-2.742-3.593-4.219 0-1.898 1.48-4.218 2.747-5.906 1.057-1.054 2.96-1.265 4.65-1.687C35.406 7.315 48.088 3.729 60.98.776c10.99-2.53 14.584 1.055 13.95 11.812-.634 11.18-.846 22.358-1.268 33.326-.212 3.375-.846 6.96-1.268 10.757-8.878-4.007-8.878-4.007-12.048-38.177C47.03 33.259 38.153 49.289 29.91 65.741 21.667 82.193 16.17 99.49 13.212 117.84c-2.959 18.984.634 36.912 6.975 57.161Z'

/** A path mirrored left to right in a box `w` wide (CSS `-scale-x-100`; core has no such style): an absolute x becomes `w - x`, a relative one `-x`, an arc turns the other way. */
export function mirrorPath(d: string, w: number): string {
  return d.replace(/([a-zA-Z])([^a-zA-Z]*)/g, (_, cmd: string, rest: string) => {
    const C = cmd.toUpperCase()
    const nums = (rest.match(/-?(?:\d*\.\d+|\d+)/g) ?? []).map(Number)
    const flip = (x: number) => +(cmd === C ? w - x : -x).toFixed(3)
    return cmd + nums.map((n, i) => (C === 'A' ? (i % 7 === 5 ? flip(n) : i % 7 === 4 ? 1 - n : i % 7 === 2 ? -n : n) : C === 'H' ? flip(n) : C === 'V' || i % 2 ? n : flip(n))).join(' ')
  })
}

const arrow = (id: string, view: [number, number], path: string, size: [number, number], at: [number, number], rotate?: number): Node => ({
  id, kind: 'shape', name: 'Arrow', slot: {},
  props: { geometry: { type: 'scene', view }, marks: [{ path, fill: c('foreground') }] },
  style: { base: { position: 'absolute', inset: { left: px(at[0]), top: px(at[1]) }, width: px(size[0]), height: px(size[1]), z: 1, ...(rotate ? { rotate } : {}) } },
})
const word = (id: string, words: string, at: [number, number]): Node => text(id, 'p', words, { size: 14, lineHeight: 20 / 14, weight: 500, margin: 0, nowrap: true, position: 'absolute', inset: { left: px(at[0]), top: px(at[1]) }, z: 1 })

/** A panel with its page width; on hover it lifts 2 px (`hover:-translate-y-0.5`). */
function tipPanel(id: string, width: number, tip: Tip): Node {
  const p = panel(id, { ...tip, width })
  return { ...p, style: { base: { ...(p.style!.base as object), transition: { what: 'transform', ms: 150, ease: 'in-out' } }, hover: { move: { x: px(0), y: px(-2) } } } } as Node
}
/** A cell of the grid; `items-end` puts its panel at the bottom, the last cell's `items-start justify-start` at the top left; `hidden! md:flex!` hides one on a phone. */
const cell = (id: string, children: Node[], base: Record<string, unknown> = {}, phone?: Record<string, unknown>): Node => ({ id, kind: 'column', name: 'Cell', slot: {}, style: { base: { position: 'relative', width: px(224), height: px(137), align: 'center', justify: 'center', padding: 16, ...base }, ...(phone ? { phone } : {}) }, children })
const series = (name: string, value: string, i: number) => ({ colour: CHART[i], name, value })
/** A row of the two-column grid; one column on a phone (`md:grid-cols-2`). */
const row = (id: string, children: Node[]): Node => ({ id, kind: 'row', name: 'Tooltip row', slot: {}, style: { base: { justify: 'center' }, phone: { direction: 'column', align: 'center' } }, children })

export const tooltipsTree = (): Node => ({
  id: 'root', kind: 'column', name: 'Chart tooltips', slot: {}, style: { base: { width: 'fill', align: 'center', color: c('foreground') } },
  children: [
    row('r1', [
      cell('c1', [word('w1', 'Label', [-35, 45]), arrow('a1', [193, 40], LABEL_ARROW, [50, 12], [5, 50]), tipPanel('t1', 128, { label: 'Page Views', indicator: 'dot', rows: [series('Desktop', '186', 0), series('Mobile', '80', 1)] })]),
      cell('c2', [word('w2', 'Name', [122, 0]), arrow('a2', [122, 148], mirrorPath(NAME_ARROW, 122), [35, 42], [85, 10]), tipPanel('t2', 128, { indicator: 'dashed', rows: [series('Chrome', '1,286', 2), series('Firefox', '1,000', 3)] })]),
    ]),
    row('r2', [
      cell('c3', [tipPanel('t3', 144, { label: 'Page Views', indicator: 'line', rows: [series('Desktop', '12,486', 2)] })], {}, { hidden: true }),
      cell('c4', [word('w4', 'Indicator', [50, 60]), tipPanel('t4', 128, { indicator: 'dot', rows: [series('Chrome', '1,286', 0)] }), arrow('a4', [75, 175], INDICATOR_ARROW, [15, 34], [30, 38], -40)], { justify: 'start', align: 'start' }),
    ]),
  ],
})

/** What `culm check` reports on `shadcn.chart` as inserted, per rule, by node id (chart-allows.ts): the literal colours of the page's series, the #666 axis labels in dark, the layers of a plot over each other, and the arrows lying on their panels and words, as shadcn's do. */
export function pageAllows(trees: Node[]) {
  const all: Node[] = []
  const walk = (n: Node): void => { all.push(n); n.children?.forEach(walk) }
  trees.forEach(walk)
  const ids = (ok: (n: Node) => boolean) => [...new Set(all.filter(ok).map((n) => n.id))].sort()
  return {
    'raw-colour': ids((n) => n.kind === 'shape' && /"#[0-9a-f]{6}"/.test(JSON.stringify(n.props))),
    contrast: ids((n) => n.kind === 'text' && !!n.name?.startsWith('Label ')),
    overlap: ['a1', 'a2', 'a4', 'legend', 'plotgr', 'plotlb', 'plotov', 'plotpl', 't1', 't2', 't4', 'w4'],
    overflow: ['w1'],
  }
}
