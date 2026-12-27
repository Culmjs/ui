import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c } from '../palette.ts'
import { traceValues } from '../styles/trace.ts'
import type { StyleName } from '../styles/index.ts'
import { chooseOf } from './style.ts'

// shadcn.trace: bases/base/ui/trace.tsx at c666d3cf with registry/styles/style-<style>.css (.cn-trace*); every number is in styles/trace.ts.
// A Trace is a column of rows; a TraceLine is `flex w-fit items-center gap-2 text-sm text-muted-foreground transition-colors` holding a 16 px icon, a title and, optionally, a description (`text-muted-foreground/70 tabular-nums`).
// The line's status is a setting: running shimmers the title (core's `animate: 'shimmer'`, the same utility as shadcn's), error is `text-destructive`, pending is `opacity-60`.
// The collapsible row is shadcn's TraceCollapsible: a trigger (the line and a chevron that turns 90 degrees when open) over a content that opens. Core's states runtime (a script) holds `expanded`, as shadcn.collapsible does. The trigger and the link
// are the whole row in shadcn (a button or an `a` around the line); here a transparent button lies over the row (core's button holds no inline icon of shadcn's size or after its label), so the click, the ring and the screen reader's label are the row's.
const px = (n: number) => ({ n, unit: 'px' as const })
const MUTED = c('muted-foreground')
// transition-colors: Tailwind's default 150 ms over cubic-bezier(0.4,0,0.2,1), core's `smooth`
const colour = { what: 'colour', ms: 150, ease: 'smooth' } as const
const ICON = 16
// shadcn's `w-fit max-w-full`: `align: start` sizes the row by its words (and keeps a `centreMaxWidth` site from putting a max-width row in the middle, centred-site.spec), the max width keeps it inside its column. No `width: 'fit'` beside them: it says the same in more bytes, and pages of AI rows are at core's css ceiling
const HELD_ROW = { slot: { align: 'start' as const } }
const pct = (n: number) => ({ n, unit: '%' as const })
const WORD = { size: 14, lineHeight: 20 / 14 } as const

const text = (id: string, name: string, words: string, base: NonNullable<Node['style']>['base'] = {}): Node => ({ id, kind: 'text', name, slot: {}, props: { level: 'span', runs: [{ text: words }] }, style: { base: { ...WORD, ...base } } })
const icon = (id: string, name: string, extra: NonNullable<Node['style']>['base'] = {}, when?: NonNullable<Node['style']>['when']): Node => ({ id, kind: 'icon', name: 'Icon', slot: {}, props: { name }, style: { base: { size: ICON, width: px(ICON), minWidth: px(ICON), ...extra }, ...(when ? { when } : {}) } })

const STATUS = ['none', 'running', 'error', 'pending'] as const
const status = chooseOf({
  none: { '$root.style.base.opacity': 1, '$root.style.base.color': c('muted-foreground') },
  running: { '$root.style.base.opacity': 1, '$root.style.base.color': c('muted-foreground'), 'title.style.base.animate': 'shimmer' },
  error: { '$root.style.base.opacity': 1, '$root.style.base.color': c('destructive') },
  pending: { '$root.style.base.opacity': 0.6, '$root.style.base.color': c('muted-foreground') },
})
const set = (key: string, label: string, path: string | string[]): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })

/** The pieces of a style's trace, for the AI elements built from it (shadcn.ai.reasoning, .tool, .sources): the row, the line, the collapsible row (its content is the caller's) and the link row. */
export function traceParts(style: StyleName) {
  const v = traceValues[style]
  const root = (id: string, children: Node[], extra: Partial<Node> = {}): Node => ({ id, kind: 'column', name: 'Trace', slot: {}, style: { base: { width: 'fill', gap: v.gap, color: MUTED, opacity: 1 } }, children, ...extra })
  // shadcn's trigger and link are the whole row (a button or an `a` around the line): a transparent button over the row (`absolute inset-0`, as the questionnaire's choice input) takes the click, the focus ring and the label for a screen reader
  const overlay = (id: string, label: string, more: Partial<Node>): Node => ({
    id,
    kind: 'button',
    name: 'Trigger',
    slot: {},
    props: { label, icon: 'chevron-right', iconOnly: true, ...more.props }, // iconOnly: the label is a visually hidden span, so culm check reads no transparent text (as shadcn.item's cover and shadcn.attachment's trigger)
    ...(more.on ? { on: more.on } : {}),
    style: { base: { position: 'absolute', z: 10, inset: { top: px(0), right: px(0), bottom: px(0), left: px(0) }, width: 'fill', height: 'fill', padding: 0, bg: '#00000000', color: '#00000000', radius: v.radius }, focus: { outline: 'none', shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: v.ring }] } },
  })
  // TraceLine: the icon, the title and the description, each a node of its own so a setting reaches it
  type Ids = { line: string; icon: string; title: string; description: string }
  // no type of its own: each word in it sets the size, and the bytes keep AI pages under core's css ceiling
  const line = (ids: Ids, iconName: string, title: string, description?: string): Node => ({
    id: ids.line,
    kind: 'row',
    name: 'Line',
    ...HELD_ROW,
    style: { base: { maxWidth: pct(100), align: 'center', gap: v.lineGap, transition: colour }, phone: { direction: 'row' } },
    children: [
      icon(ids.icon, iconName),
      // `min-w-0 truncate`: one line, cut at the row's edge
      text(ids.title, 'Title', title, { clampLines: 1, minWidth: px(0) }),
      ...(description ? [text(ids.description, 'Description', description, { color: { style: 'shadcn-muted-foreground', alpha: 0.7 }, nowrap: true })] : []),
    ],
  })
  const ONE: Ids = { line: 'line', icon: 'icon', title: 'title', description: 'description' }
  const numbered = (n: number): Ids => ({ line: `line${n}`, icon: `icon${n}`, title: `title${n}`, description: `description${n}` })
  const single = (iconName: string, title: string, description?: string): Node => root('root', [line(ONE, iconName, title, description)])
  type Collapsible = { /** the state's name: a row inside another row's content needs its own (core refuses a state held by a node around it) */ state?: string; icon?: string | null; title?: string; description?: string; open?: boolean; content?: Node[]; contentStyle?: NonNullable<Node['style']>['base'] }
  const collapsible = (o: Collapsible = {}): Node => {
    const S = o.state ?? 'expanded'
    // A row that loads open keys its fade on a second state that only its own click sets: keyed on S it also ran on load, where shadcn's Radix content does not fade
    const F = o.open ? S.replace('expanded', 'seen') : S
    return {
    id: 'root',
    kind: 'column',
    name: 'Trace',
    slot: {},
    state: [{ name: S, values: 'on-off', initial: o.open ? 'on' : 'off' }, ...(o.open ? [{ name: F, values: 'on-off' as const, initial: 'off' }] : [])],
    // the head and the content sit with no gap: the content's own margin is shadcn's space
    style: { base: { width: 'fill', gap: 0, color: MUTED, opacity: 1 } },
    children: [
      {
        id: 'head',
        kind: 'row',
        name: 'Trigger',
        ...HELD_ROW,
        style: { base: { position: 'relative', maxWidth: pct(100), align: 'center', gap: v.triggerGap, radius: v.radius, transition: colour, ...WORD }, hover: { color: c('foreground') }, phone: { direction: 'row' } },
        children: [
          // `icon: null` is a line with no icon before its title (the reasoning line)
          (() => {
            const l = line(ONE, o.icon ?? 'terminal', o.title ?? 'Ran node --version', o.description)
            if (o.icon === null) l.children = l.children!.filter((k) => k.id !== 'icon')
            return l
          })(),
          icon('chevron', 'chevron-right', { transition: { what: 'transform', ms: 150, ease: 'smooth' } }, [{ state: S, is: 'on', decl: { rotate: 90 } }]),
          overlay('trigger', o.title ?? 'Ran node --version', { on: [{ on: 'click', do: { toggle: S } }, ...(o.open ? [{ on: 'click' as const, do: { set: F, to: 'on' } }] : [])] }),
        ],
      },
      {
        id: 'content',
        kind: 'column',
        name: 'Content',
        slot: {},
        style: { base: { hidden: true, ...WORD, color: MUTED, margin: [v.inner.top, 0, v.inner.bottom, v.inner.left], padding: [0, v.inner.padRight, 0, v.inner.padLeft], borderLeft: { width: 1, color: c('border') }, ...o.contentStyle }, when: [{ state: S, is: 'on', decl: { hidden: false } }] },
        // shadcn's panel slides its height in `slideMs` on Tailwind's default curve. Core's `details` opening slide cannot draw this row (the summary is text and one trailing icon that turns 180 degrees: no leading icon, no 90 degree chevron, and `open` styles the details alone), and a state-hidden node is display: none, which never transitions: so the detail fades in over the same time, on a motion step's ease-out, the only curve besides linear and expo-out (gap trace-content-slide)
        motion: { trigger: { state: F, is: 'on' }, steps: [{ target: 'self', from: { opacity: 0 }, to: { opacity: 1 }, durationMs: v.slideMs, ease: 'ease-out' }] },
        children: o.content ?? [text('detail', 'Detail', 'v24.18.0', { size: 16, lineHeight: v.inner.leading })],
      },
    ],
  }
  }
  // `<a><TraceLine><TraceTitle/><TraceIcon>↗</TraceIcon></TraceLine></a>`: the line (title, then the arrow) under a transparent link over the whole row
  const link = (): Node => {
    const l = line(ONE, 'external', 'Install Astro')
    // `<TraceIcon>` has `-ml-1`: the arrow sits 4 px closer to the title
    const arrow = l.children![0]
    arrow.style = { ...arrow.style, base: { ...arrow.style!.base, margin: [0, 0, 0, -4] } }
    l.children = [l.children![1], arrow, overlay('link', 'Install Astro', { props: { link: { page: '/' } } })]
    l.style = { ...l.style, base: { ...l.style!.base, position: 'relative', radius: v.radius }, hover: { color: c('foreground') } }
    return root('root', [l])
  }
  const group = (): Node => root('root', [line(ONE, 'search', 'Searched for minimumReleaseAge'), line(numbered(2), 'file', 'Read package.json'), line(numbered(3), 'terminal', 'Ran pnpm install')])
  return { v, root, line, overlay, collapsible, link, group, single, numbered, text, icon, ONE }
}
export type TraceParts = ReturnType<typeof traceParts>

export function traceKit(style: StyleName): BlockDef {
  const { single, collapsible, group, link } = traceParts(style)
  return {
    id: 'shadcn.trace',
    version: 2,
    name: 'Trace',
    category: 'content',
    guide:
      'A list of rows for an agent\'s steps. Looks: line (one TraceLine: icon, title, optional description; settings title, description, icon, status), with-description, collapsible (a row that opens to detail: settings title, rowName, icon, detail), group (three lines: settings title, title2, title3) and link (an <a> line with an arrow: settings title, rowName, link). Status: none, running (the title shimmers), error, pending.',
    looks: [
      { id: 'line', name: 'Line', tree: single('search', 'Searched for minimumReleaseAge') },
      { id: 'with-description', name: 'With description', tree: single('file', 'Edited trace.tsx', '+12 -3') },
      { id: 'collapsible', name: 'Collapsible', tree: collapsible() },
      { id: 'group', name: 'Group', tree: group() },
      { id: 'link', name: 'Link', tree: link() },
    ],
    settings: [
      // the line looks write these; the collapsible's trigger and detail have their own, and each look skips the ones it has no node for
      set('title', 'Title', 'title.props.runs'),
      // a text setting writes runs to every path it has, and a button's label is a plain string (core refuses runs there): the name a screen reader reads for the row or the link is its own setting
      { key: 'rowName', label: 'Row name (screen readers)', type: 'text', actions: [{ do: 'set', path: ['trigger.props.label', 'link.props.label'] }] },
      set('title2', 'Second line title', 'title2.props.runs'),
      set('title3', 'Third line title', 'title3.props.runs'),
      set('description', 'Description', 'description.props.runs'),
      { key: 'icon', label: 'Icon', type: 'text', actions: [{ do: 'set', path: 'icon.props.name' }] },
      { key: 'link', label: 'Link', type: 'link', actions: [{ do: 'set', path: 'link.props.link' }] },
      set('detail', 'Detail', 'detail.props.runs'),
      { key: 'status', label: 'Status', type: 'select', options: STATUS.map((value) => ({ label: value, value })), actions: [{ do: 'choose', options: status, default: 'none' }] },
    ],
  }
}

export const traceBlock: BlockDef = traceKit('new-york')
