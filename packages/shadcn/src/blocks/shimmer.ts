import type { BlockDef, Node, SettingFn } from '@culmjs/core'
import { c, NAMES } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { markerKit } from './marker.ts'
import { spinnerKit } from './spinner.ts'

// shadcn.shimmer: utils/shimmer (https://ui.shadcn.com/docs/utils/shimmer), its previews, drawn there in Rhea. The default sweep (2 s, 110 degrees, a band of 3ch + 40 px)
// is core's `animate: 'shimmer'`, in css. What core cannot be told (colour, duration, band, angle, once, reverse, right to left, none from a width on)
// the island `shadcn-shimmer` (islands/shimmer.ts) sets on each shimmering text inside it. Without script every text has the default sweep.
type Run = { color?: string; duration?: number; spread?: number; angle?: number; once?: boolean; reverse?: boolean; wide?: boolean }

const px = (n: number) => ({ n, unit: 'px' as const })
const line = (id: string, words: string, extra: Record<string, unknown> = {}, props: Record<string, unknown> = {}): Node => ({
  id, kind: 'text', name: 'Shimmer', slot: {}, props: { level: 'p', runs: [{ text: words }], ...props },
  style: { base: { margin: 0, size: 14, lineHeight: 20 / 14, color: c('muted-foreground'), textAlign: 'center', animate: 'shimmer', ...extra } as never },
})
const WORDS = 'Generating response…'
const column = (id: string, gap: number, children: Node[], base: Record<string, unknown> = {}): Node => ({ id, kind: 'column', name: 'Column', slot: {}, style: { base: { align: 'center', gap, ...base } as never }, children })
const island = (id: string, settings: Run, children: Node[]): Node =>
  ({ id, kind: 'island', name: 'Script', slot: {}, props: { island: 'shadcn-shimmer', ...(Object.keys(settings).length ? { settings } : {}) }, style: { base: { maxWidth: 'fill' } }, children }) as never
const one = (id: string, settings: Run = {}, words = WORDS, props: Record<string, unknown> = {}): Node => island(`${id}i`, settings, [line(id, words, {}, props)])
const note = (id: string, words: string): Node => ({ id, kind: 'text', name: 'Label', slot: {}, props: { level: 'p', runs: [{ text: words }], dir: 'ltr' }, style: { base: { margin: 0, size: 12, lineHeight: 16 / 12, font: 'sys:mono', textAlign: 'center', color: c('muted-foreground') } } } as Node)
/** Two columns, side by side above a phone: each a line over its name. */
const pair = (cells: [Node, string][]): Node => ({
  id: 'root', kind: 'row', name: 'Row', slot: {},
  style: { base: { width: 'fill', maxWidth: px(512), place: 'center', gap: 24, justify: 'center' }, phone: { direction: 'column' } },
  // each line as wide as its column, as shadcn's: the light's speed follows the width
  children: cells.map(([n, label], k) => column(`col${k}`, 12, [{ ...n, style: { base: { width: 'fill' } } }, note(`note${k}`, label)], { width: 'fill' })),
})
const centred = (id: string, gap: number, children: Node[]) => column(id, gap, children, { width: 'fill' })

const marker = (style: StyleName): Node => {
  const spin = spinnerKit(style).looks.find((l) => l.id === 'muted')!.tree
  const row = (id: string, children: Node[]): Node => ({ id, kind: 'row', name: 'Marker', slot: {}, style: { base: { direction: 'row', align: 'center', gap: 8, width: 'fill' }, phone: { direction: 'row' } }, children })
  // the kit's own separator marker, with a shimmering label
  const split = markerKit(style).looks.find((l) => l.id === 'separator')!.tree
  const wrap = island('root', {}, [
    column('markers', 16, [
      row('status', [{ ...spin, id: 'spinner' }, line('t1', 'Thinking...', { textAlign: 'start' })]),
      { ...split, id: 'split', style: { ...split.style, base: { ...split.style!.base, width: 'fill' } }, children: [split.children![0]!, line('t2', 'Reading 4 files', { nowrap: true, minWidth: 'fit' }), split.children![2]!] },
    ], { width: 'fill', align: 'start', maxWidth: px(384), place: 'center' }),
  ])
  // the separator's two lines take what the words leave: the island is as wide as its place
  return { ...wrap, style: { base: { width: 'fill' } } }
}

const looks = (style: StyleName): { id: string; name: string; tree: Node }[] => [
  { id: 'demo', name: 'Demo', tree: centred('root', 0, [one('t1')]) },
  { id: 'color', name: 'Colour', tree: centred('root', 8, [one('t1', { color: '#3080ff/60' }), one('t2', { color: '#378add' })]) },
  { id: 'duration', name: 'Duration', tree: pair([[one('t1'), 'shimmer'], [one('t2', { duration: 1000 }), 'shimmer-duration-1000']]) },
  { id: 'spread', name: 'Spread', tree: pair([[one('t1', { spread: 16 }), 'shimmer-spread-4'], [one('t2', { spread: 96 }), 'shimmer-spread-24']]) },
  { id: 'angle', name: 'Angle', tree: pair([[one('t1'), 'shimmer'], [one('t2', { angle: 45 }), 'shimmer-angle-45']]) },
  { id: 'none', name: 'Disabled', tree: centred('root', 12, [one('t1', { wide: true }), note('note0', 'shimmer md:shimmer-none')]) },
  // shimmer-rtl.tsx: each column its own direction, on a site of either
  { id: 'rtl', name: 'Right to left', tree: pair([[one('t1', {}, WORDS, { dir: 'ltr' }), 'dir="ltr"'], [one('t2', {}, 'جارٍ إنشاء الرد…', { dir: 'rtl' }), 'dir="rtl"']]) },
  { id: 'marker', name: 'With marker', tree: marker(style) },
  {
    id: 'once', name: 'Play once',
    tree: centred('root', 0, [island('t1i', { duration: 1100, once: true }, [
      column('stack', 16, [line('t1', WORDS), { id: 'replay', kind: 'button', name: 'Replay', slot: {}, props: { label: 'Replay', type: 'button' }, style: buttonKit(style).styleOf('outline', 'sm') } as Node]),
    ])]),
  },
]

const isShimmer = (n: Node) => n.kind === 'island' && (n.props as { island?: string }).island === 'shadcn-shimmer'
const all = (n: Node, is: (n: Node) => boolean, out: Node[] = []): Node[] => {
  if (is(n)) out.push(n)
  for (const k of n.children ?? []) all(k, is, out)
  return out
}
const texts = (root: Node) => all(root, (n) => n.kind === 'text' && n.name === 'Shimmer')
const settingsOf = (n: Node): Run => ((n.props as { settings?: Run }).settings ?? {})

/** A theme colour's css variable is written only where css names it (core style/look.js), and the module's own reference does not: a text of the block names it in a border that has no width. */
const named = (n: Node, color: string) => {
  const name = color.split('/')[0]!
  const { border: _, ...base } = n.style!.base as Record<string, unknown>
  n.style = { ...n.style, base: { ...base, ...((NAMES as readonly string[]).includes(name) ? { border: { width: 0, color: c(name) } } : {}) } as never }
}

/** One of the module's settings, on every shimmer of the block; the default is not stored. */
const run = <K extends keyof Run>(key: K, unset: NonNullable<Run[K]> | '', check?: (v: NonNullable<Run[K]>) => NonNullable<Run[K]>): SettingFn => ({
  read: (root) => settingsOf(all(root, isShimmer)[0] ?? root)[key] ?? unset,
  apply: (root, value) => {
    const islands = all(root, isShimmer)
    if (value === (settingsOf(islands[0] ?? root)[key] ?? unset)) return root
    const v = check ? check(value as NonNullable<Run[K]>) : (value as NonNullable<Run[K]>)
    for (const n of islands) {
      const { [key]: _, ...others } = settingsOf(n)
      const settings = { ...others, ...(v === unset ? {} : { [key]: v }) }
      const { settings: _s, ...props } = n.props as Record<string, unknown>
      n.props = { ...props, ...(Object.keys(settings).length ? { settings } : {}) } as never
      if (key === 'color') for (const t of texts(n)) named(t, String(v))
    }
    return root
  },
})

const colour = (value: string) => {
  const v = value.trim().toLowerCase()
  if (!v) return ''
  const [name, alpha, ...more] = v.split('/')
  const known = /^#([\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/.test(name) || [...NAMES, 'brand', 'ink', 'bg', 'line'].includes(name)
  if (!known || more.length || (alpha !== undefined && !/^(100|[1-9]?\d)$/.test(alpha)))
    throw new Error(`The shimmer's colour is a theme colour ("primary", "destructive", "brand"), or a hex colour ("#378add"), each with an optional strength ("primary/60"): "${value}" is neither.`)
  return v
}

const words = (i: number): SettingFn => ({
  read: (root) => (texts(root)[i]?.props as { runs?: { text?: string }[] } | undefined)?.runs?.map((r) => r.text ?? '').join('') ?? '',
  apply: (root, value) => {
    const n = texts(root)[i]
    if (n) n.props = { ...n.props, runs: [{ text: String(value) }] } as never
    return root
  },
})
const offFn: SettingFn = {
  read: (root) => texts(root).every((n) => (n.style!.base as { animate?: string }).animate === undefined),
  apply: (root, value) => {
    for (const n of texts(root)) {
      const { animate: _, ...base } = n.style!.base as Record<string, unknown>
      n.style = { ...n.style, base: { ...base, ...(value ? {} : { animate: 'shimmer' }) } as never }
    }
    return root
  },
}
export const shimmerSettingFns = (): Record<string, SettingFn> => ({
  'shadcn.shimmer.words': words(0),
  'shadcn.shimmer.words2': words(1),
  'shadcn.shimmer.color': run('color', '', colour),
  'shadcn.shimmer.duration': run('duration', 2000),
  'shadcn.shimmer.spread': run('spread', 0),
  'shadcn.shimmer.angle': run('angle', 20),
  'shadcn.shimmer.once': run('once', false as never),
  'shadcn.shimmer.reverse': run('reverse', false as never),
  'shadcn.shimmer.off': offFn,
})

export function shimmerKit(style: StyleName): BlockDef {
  return {
    id: 'shadcn.shimmer',
    version: 1,
    name: 'Shimmer',
    category: 'content',
    guide: "shadcn's shimmer: light crossing the letters in the text's colour, in the reading direction; still under reduced motion and forced colours. Looks: demo, color, duration, spread, angle, none (still from 768 px), rtl, marker, once (with Replay). Settings: words, words2, color (theme colour or hex, \"primary/60\"), duration (ms), spread (half the band in px, 0 = 3ch + 40), angle, once, reverse, off. Without script: the default sweep, left to right.",
    looks: looks(style),
    settings: [
      { key: 'words', label: 'Words', type: 'text', fn: 'shadcn.shimmer.words' },
      { key: 'words2', label: 'Second words', type: 'text', fn: 'shadcn.shimmer.words2' },
      { key: 'color', label: 'Colour of the light', type: 'text', fn: 'shadcn.shimmer.color' },
      { key: 'duration', label: 'One sweep (ms)', type: 'number', min: 200, max: 20000, fn: 'shadcn.shimmer.duration' },
      { key: 'spread', label: 'Half the band (px)', type: 'number', min: 0, max: 400, fn: 'shadcn.shimmer.spread' },
      { key: 'angle', label: 'Angle (degrees)', type: 'number', min: 0, max: 80, fn: 'shadcn.shimmer.angle' },
      { key: 'once', label: 'Play once', type: 'switch', fn: 'shadcn.shimmer.once' },
      { key: 'reverse', label: 'Sweep the other way', type: 'switch', fn: 'shadcn.shimmer.reverse' },
      { key: 'off', label: 'No shimmer', type: 'switch', fn: 'shadcn.shimmer.off' },
    ],
  }
}

export const shimmerBlock: BlockDef = shimmerKit('new-york')
