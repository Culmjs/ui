import type { BlockDef, Node, SettingFn } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn.scroll-fade: utils/scroll-fade (https://ui.shadcn.com/docs/utils/scroll-fade), its seven previews, drawn there in Rhea; the three styles share them (the same radii and colours).
// The fade: `min(12%,40px)` (or 16, 96 px), grown over the first and last 96 px of the scroll, ease-in-out. Both ends of a horizontal box are core's `edgeFade`, with no script.
// Every other case is the island `shadcn-scroll-fade` (islands/scroll-fade.ts) beside the box; the tree draws the rest picture with core's static `mask`, which the module takes over.
const px = (n: number) => ({ n, unit: 'px' as const })
const NUMBERED = Array.from({ length: 12 }, (_, i) => `Item ${i + 1}`)
const TASKS = ['Inbox triage', 'Design review', 'API contract', 'QA pass', 'Launch notes', 'Metrics follow-up']
const CHIPS = ['Design', 'Engineering', 'Marketing', 'Product', 'Research', 'Sales', 'Support', 'Operations', 'Finance', 'Legal', 'People', 'Security']
const AR = ['تصميم', 'هندسة', 'تسويق', 'منتج', 'أبحاث', 'مبيعات', 'دعم', 'عمليات', 'مالية', 'قانوني']

type Edges = 'both' | 'start' | 'end'
type Size = 'default' | '4' | '24' | 'none'
/** What the module reads. `edges: 'keep'`: the fade is core's and the module only draws the focus ring. */
type Fade = { x?: boolean; flip?: boolean; edges: Edges | 'keep'; size: Size }

const chip = (id: string, words: string, x: boolean, rtl: boolean): Node => ({
  id, kind: 'text', name: 'Item', slot: {}, props: { level: 'p', runs: [{ text: words }], ...(rtl ? { dir: 'rtl' } : {}) },
  style: { base: { margin: 0, size: 14, lineHeight: 20 / 14, radius: 10, bg: c('muted'), padding: [10, 12, 10, 12], ...(x ? { nowrap: true, minWidth: 'fit' } : {}) } },
})

/** The static mask of the rest picture: the far end's fade, where there is one and the content runs past the box (`over`). Core's mask is a percentage of the box. */
const rest = (s: Fade, over: boolean, extent: number) => {
  if (!over || s.edges === 'start' || s.edges === 'keep' || s.size === 'none') return undefined
  const depth = s.size === 'default' ? Math.min(extent * 0.12, 40) : Number(s.size) * 4
  return { edge: s.x ? ('right' as const) : ('bottom' as const), strength: Math.round((depth / extent) * 100) }
}

/** A bordered frame over its module and the box that scrolls. `height` 0: as tall as its content. */
const frame = (p: string, o: { words: string[]; x?: boolean; height?: number; fade: Fade; over?: boolean; rtl?: boolean }): Node => {
  const { x = false, height = 0, fade, over = true, rtl = false } = o
  const chips = o.words.map((w, i): Node => {
    const n = chip(`${p}t${i}`, w, x, rtl)
    return rtl ? { id: `${p}f${i}`, kind: 'box', name: 'Flip', slot: {}, style: { base: { flip: { x: true }, minWidth: 'fit' } }, children: [n] } as Node : n
  })
  const mask = rest(fade, over, x ? 318 : height)
  // shadcn's inner wrapper, so that the Scroller shrinks nothing put inside; a grid column 'fit' is its `w-max`
  const items: Node = {
    id: `${p}items`, kind: x ? 'row' : 'column', name: 'Items', slot: {},
    style: { ...(x ? { phone: { direction: 'row' } } : {}), base: { ...(x ? { direction: 'row', wrap: false } : {}), gap: 6, padding: 6 } as never },
    children: chips,
  }
  const view: Node = {
    id: `${p}view`, kind: x ? 'grid' : 'column', name: 'Scroller', slot: {},
    style: {
      ...(x ? { phone: { columns: ['fit'] } } : {}),
      base: {
        ...(x ? { columns: ['fit'], overflow: 'scroll-x' } : { overflow: 'scroll-y', ...(height ? { height: px(height) } : {}) }),
        scrollbar: 'none', gap: 0,
        ...(fade.edges === 'keep' ? { edgeFade: true } : mask ? { mask } : {}),
      } as never,
    },
    children: [items],
  }
  const island: Node = { id: `${p}fade`, kind: 'island', name: 'Script', slot: {}, props: { island: 'shadcn-scroll-fade', settings: { ...fade } }, style: { base: { hidden: true } }, children: [] } as never
  return { id: `${p}frame`, kind: 'box', name: 'Frame', slot: {}, style: { base: { width: 'fill', radius: 18, overflow: 'clip', border: { width: 1, color: c('border') }, ...(rtl ? { flip: { x: true } } : {}) } }, children: [island, view] }
}

const column = (id: string, gap: number, children: Node[], extra: Record<string, unknown> = {}): Node => ({ id, kind: 'column', name: 'Column', slot: {}, style: { base: { width: 'fill', maxWidth: px(320), place: 'center', gap, ...extra } as never }, children })
const labelled = (p: string, label: string, child: Node): Node =>
  column(`${p}pair`, 12, [child, { id: `${p}label`, kind: 'text', name: 'Label', slot: {}, props: { level: 'p', runs: [{ text: label }] }, style: { base: { margin: 0, size: 12, lineHeight: 16 / 12, font: 'sys:mono', textAlign: 'center', color: c('muted-foreground') } } } as Node])

const BOTH: Fade = { edges: 'both', size: 'default' }
const X: Fade = { x: true, edges: 'keep', size: 'default' }

const LOOKS: { id: string; name: string; tree: Node }[] = [
  { id: 'demo', name: 'Demo', tree: column('root', 0, [frame('a', { words: NUMBERED, height: 288, fade: BOTH })]) },
  { id: 'overflow', name: 'No overflow', tree: column('root', 0, [frame('a', { words: NUMBERED.slice(0, 3), fade: BOTH, over: false })]) },
  { id: 'horizontal', name: 'Horizontal', tree: column('root', 0, [frame('a', { words: CHIPS, x: true, fade: X })]) },
  {
    id: 'edge', name: 'Edges',
    tree: column('root', 24, [
      labelled('a', 'scroll-fade-t', frame('a', { words: TASKS, height: 144, fade: { edges: 'start', size: 'default' } })),
      labelled('b', 'scroll-fade-b', frame('b', { words: TASKS, height: 144, fade: { edges: 'end', size: 'default' } })),
      labelled('d', 'scroll-fade-s', frame('d', { words: CHIPS.slice(0, 8), x: true, fade: { x: true, edges: 'start', size: 'default' } })),
      labelled('e', 'scroll-fade-e', frame('e', { words: CHIPS.slice(0, 8), x: true, fade: { x: true, edges: 'end', size: 'default' } })),
    ]),
  },
  {
    id: 'size', name: 'Sizes',
    tree: column('root', 24, (['4', '24'] as const).map((size, i) => labelled('ab'[i], `scroll-fade-${size}`, frame('ab'[i], { words: NUMBERED.slice(0, 8), height: 192, fade: { edges: 'both', size } })))),
  },
  {
    id: 'none', name: 'Disabled',
    tree: column('root', 24, [
      labelled('a', 'scroll-fade', frame('a', { words: NUMBERED.slice(0, 8), height: 192, fade: BOTH })),
      labelled('b', 'scroll-fade scroll-fade-none', frame('b', { words: NUMBERED.slice(0, 8), height: 192, fade: { edges: 'both', size: 'none' } })),
    ], { width: 'fit' }),
  },
  { id: 'rtl', name: 'Right to left', tree: column('root', 0, [frame('a', { words: AR, x: true, rtl: true, fade: { x: true, flip: true, edges: 'both', size: 'default' } })]) },
]

/** The frames of a block: a box holding the module's node and the box that scrolls. */
const frames = (n: Node, out: Node[] = []): Node[] => {
  if (n.children?.[0]?.kind === 'island' && (n.children[0].props as { island?: string }).island === 'shadcn-scroll-fade') out.push(n)
  else for (const k of n.children ?? []) frames(k, out)
  return out
}
const fadeOf = (f: Node) => (f.children![0].props as { settings: Fade }).settings

/** Writes a frame's settings and the picture that follows from them: core's fade where it says the same thing (both ends, horizontal, the default depth), else the static rest mask. */
const repaint = (f: Node, next: Fade) => {
  const [island, view] = f.children!
  const core = !!next.x && !next.flip && next.size === 'default' && (next.edges === 'both' || next.edges === 'keep')
  const s: Fade = { ...next, edges: core ? 'keep' : next.edges === 'keep' ? 'both' : next.edges }
  island.props = { ...island.props, settings: s } as never
  const { mask: _m, edgeFade: _e, ...base } = view.style!.base as Record<string, unknown>
  const height = (base.height as { n: number } | undefined)?.n ?? 0
  const items = view.children?.[0]?.children?.length ?? view.children?.length ?? 0
  const mask = rest(s, s.x ? items > 0 : height > 0 && items * 46 + 6 > height, s.x ? 318 : height)
  view.style = { ...view.style, base: { ...base, ...(core ? { edgeFade: true } : mask ? { mask } : {}) } as never }
}

const choice = (key: 'edges' | 'size', values: readonly string[]): SettingFn => ({
  read: (root) => {
    const f = frames(root)[0]
    const v = f ? fadeOf(f)[key] : values[0]
    return v === 'keep' ? 'both' : v
  },
  apply: (root, value) => {
    for (const f of frames(root)) if ((fadeOf(f)[key] === 'keep' ? 'both' : fadeOf(f)[key]) !== value) repaint(f, { ...fadeOf(f), [key]: value })
    return root
  },
})
const heightFn: SettingFn = {
  read: (root) => (frames(root).map((f) => (f.children![1].style!.base as { height?: { n: number } }).height?.n).find(Boolean) ?? 0),
  apply: (root, value) => {
    for (const f of frames(root)) {
      const view = f.children![1]
      if (view.kind !== 'column') continue
      const { height: _h, ...base } = view.style!.base as Record<string, unknown>
      view.style = { ...view.style, base: { ...base, ...(Number(value) ? { height: px(Number(value)) } : {}) } as never }
      repaint(f, fadeOf(f))
    }
    return root
  },
}
export const scrollFadeSettingFns = (): Record<string, SettingFn> => ({
  'shadcn.scroll-fade.edges': choice('edges', ['both', 'start', 'end']),
  'shadcn.scroll-fade.size': choice('size', ['default', '4', '24', 'none']),
  'shadcn.scroll-fade.height': heightFn,
})

export function scrollFadeKit(_style: StyleName): BlockDef {
  return {
    id: 'shadcn.scroll-fade',
    version: 1,
    name: 'Scroll fade',
    category: 'content',
    guide: "shadcn's scroll-fade: a scrolling box that fades where more lies; content that fits has no fade. Put your blocks into Items. In rtl, each into a Flip box (copy one). In a row without script, a full-width block squeezes the others: each into a box with minWidth fit. Looks: demo, overflow, horizontal, edge, size, none, rtl. Settings: edges (both, start = top or left, end), size (default = 12% up to 40 px, 4, 24, none), height (0 = its content's), width. Without script a vertical end stays faded.",
    looks: LOOKS,
    settings: [
      { key: 'edges', label: 'Edges', type: 'select', options: [{ label: 'Both', value: 'both' }, { label: 'Start (top or left)', value: 'start' }, { label: 'End (bottom or right)', value: 'end' }], fn: 'shadcn.scroll-fade.edges' },
      { key: 'size', label: 'Fade size', type: 'select', options: ['default', '4', '24', 'none'].map((v) => ({ label: v, value: v })), fn: 'shadcn.scroll-fade.size' },
      { key: 'height', label: 'Height', type: 'number', min: 0, max: 800, fn: 'shadcn.scroll-fade.height' },
      { key: 'width', label: 'Width', type: 'number', min: 120, max: 1200, actions: [{ do: 'set', path: '$root.style.base.maxWidth', as: { unit: 'px' } }] },
    ],
  }
}

export const scrollFadeBlock: BlockDef = scrollFadeKit('new-york')
