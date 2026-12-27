import type { BlockDef, Color, Node } from '@culmjs/core'
import { c, DESTRUCTIVE_TINT, TRANSPARENT } from '../palette.ts'
import { bubbleValues } from '../styles/bubble.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { chooseOf, labels, type Decl, type Layers } from './style.ts'

// shadcn.bubble: shadcn v4 (new-york) bubble.tsx at c666d3cf. BubbleGroup `flex min-w-0 flex-col gap-2`; Bubble `relative flex w-fit max-w-[80%] min-w-0 flex-col gap-1`, `self-end` at align end, `max-w-full` for ghost;
// BubbleContent `w-fit max-w-full min-w-0 overflow-hidden rounded-xl border border-transparent px-3 py-2 text-sm leading-relaxed` (rounded-xl is 14 px, text-sm 14 over 22.75); BubbleReactions
// `absolute z-10 flex w-fit items-center justify-center gap-1 rounded-full bg-muted px-1.5 py-0.5 text-sm ring-3 ring-card` at `top-0 -translate-y-3/4` or `bottom-0 translate-y-3/4`, `left-3` or `right-3`.
// Looks: default (a text content: no hover), link (the content as a button: `[button,a]` rules, hover and focus-visible), group (BubbleGroup: three bubbles) and confirm (reactions holding shadcn's ghost xs button: `has-[button]:p-0`).
// Colours core has no token for (SOURCE.md, Palette budget and the bubble notes). `tinted` is `oklch(from var(--primary) 0.93 calc(c*0.4) h)` (0.3 in dark): a colour computed from `--primary`, so it is the one new palette slot `shadcn-tinted` (the 32nd), per base, light and dark.
// A hover that is `color-mix(in oklch, <base>, var(--foreground) 5%)` (secondary, muted), a tinted hover or a hover that differs between light and dark (outline `dark:hover:bg-input/30`, ghost `dark:hover:bg-muted/50`) is written as a hover fill (a palette colour at 80%) plus a veil:
// a flat gradient in the hover layer, a palette colour at an alpha over it. The veil is its own property (`background-image`), so a `dark` layer does not undo it, and each fit was measured in the gate (neutral base): a single veil over the rest fill is 2 to 3 levels off in one scheme.
// The fits are tied to the neutral base and a page-coloured parent: a base whose `secondary` or `primary` differs (stone, zinc, gray, slate) is off by a level or two (SOURCE.md).
const px = (n: number) => ({ n, unit: 'px' as const })
const pct = (n: number) => ({ n, unit: '%' as const })
const tint = DESTRUCTIVE_TINT
const ring = (color: Color) => ({ x: 0, y: 0, blur: 0, spread: 3, color })
const phoneRow = { phone: { direction: 'row' as const } }
const body: Decl = { size: 14, lineHeight: 1.625 }
// a flat 2-stop gradient: the hover veil
const veil = (color: Color, alpha: number) => ({ angle: 0, stops: [{ color, at: 0, alpha }, { color, at: 100, alpha }] })

// border border-transparent: a real 1 px border, transparent, so the focus ring's `border-ring` changes only its colour (as shadcn.item's cover).
const clear = { width: 1, color: TRANSPARENT }
type Variant = { bubble: Decl; content: Layers; hover?: Layers['hover']; darkHover?: Layers['darkHover'] }
/** The ids of the bubbles of a look and of each bubble's content and link. */
const N = [1, 2, 3]
const suffix = (n: number) => (n === 1 ? '' : String(n))
export const bubbleId = (n: number) => `bubble${suffix(n)}`
export const contentId = (n: number) => `content${suffix(n)}`

const textNode = (id: string, name: string, words: string, base: Decl, level: 'p' | 'span' = 'p'): Node => ({ id, kind: 'text', name, slot: {}, props: { level, runs: [{ text: words }] }, style: { base } })

/** The pieces of the bubble in a style, which shadcn.message draws too. */
export type BubbleKit = {
  VARIANTS: Record<string, Variant>
  writesOf: (v: Variant, ns?: number[], link?: boolean) => Record<string, unknown>
  content: (id: string, words: string) => Node
  bubbleOf: (n: number, middle: Node, tail?: Node[]) => Node
  block: BlockDef
}
export function bubbleKit(style: StyleName): BubbleKit {
  const t = bubbleValues[style]
  const { styleOf } = buttonKit(style)
  const frame: Decl = { radius: t.radius, padding: [t.padY, 12, t.padY, 12], border: clear }
  const FOCUS: Layers['focus'] = { borderColor: c('ring'), outline: 'none', shadow: [ring(c(t.ring))] }

  // Each variant writes every path it owns; the hover and focus layers exist on the link only (`:is(button,a):hover`, `[button,a]:focus-visible`).
  // `text` colour names: a variant without a text colour takes the page's (a link takes the brand colour unless told: `ink`).
  const VARIANTS: Record<string, Variant> = {
    default: { bubble: { maxWidth: pct(80) }, content: { base: { ...frame, bg: c('primary'), color: c('primary-foreground') } }, hover: { bg: c('primary-80') } },
    secondary: { bubble: { maxWidth: pct(80) }, content: { base: { ...frame, bg: c('secondary'), color: c('secondary-foreground') } }, hover: { bg: c('secondary-80'), gradient: veil(c('primary'), 0.0745) } },
    muted: { bubble: { maxWidth: pct(80) }, content: { base: { ...frame, bg: c('muted') } }, hover: { bg: c('secondary-80'), gradient: veil(c('primary'), 0.0745) } },
    tinted: { bubble: { maxWidth: pct(80) }, content: { base: { ...frame, bg: c('tinted'), color: c('foreground') } }, hover: { bg: c('secondary-80'), gradient: veil(c('primary'), 0.1373) } },
    outline: { bubble: { maxWidth: pct(80) }, content: { base: { ...frame, bg: c('background'), border: { width: 1, color: c('border') } } }, hover: { gradient: veil(c('foreground'), 0.04), color: c('foreground') } },
    // ghost: `border-none` is on the bubble (no border there), the content keeps its transparent border and loses its radius, fill and padding
    ghost: { bubble: { maxWidth: pct(100) }, content: { base: { radius: 0, padding: 0, border: clear } }, hover: { bg: c('input-30'), gradient: veil(c('border'), 0.102), color: c('foreground') } },
    destructive: { bubble: { maxWidth: pct(80) }, content: { base: { ...frame, bg: tint[10].light, color: c('destructive') }, dark: { bg: tint[20].dark } }, hover: { gradient: veil(c('destructive'), 0.111) }, darkHover: { gradient: veil(c('destructive'), 0.125) } },
  }

  /** The paths a variant writes: for the bubbles `ns` and, with `link`, the link look's content. shadcn.message reuses it for its bubbles (no link). */
  const writesOf = (v: Variant, ns: number[] = N, link = true) => {
    const out: Record<string, unknown> = {}
    for (const n of ns) {
      for (const [k, x] of Object.entries(v.bubble)) out[`${bubbleId(n)}.style.base.${k}`] = x
      for (const [layer, decl] of Object.entries(v.content)) for (const [k, x] of Object.entries(decl)) out[`${contentId(n)}.style.${layer}.${k}`] = x
    }
    if (!link) return out
    // the link: the same base, a link colour for a fill-less variant, the hover and the focus
    const base = { ...v.content.base, ...(v.content.base?.color === undefined ? { color: 'ink' as const } : {}) }
    for (const [k, x] of Object.entries(base)) out[`link.style.base.${k}`] = x
    for (const [k, x] of Object.entries(v.content.dark ?? {})) out[`link.style.dark.${k}`] = x
    for (const [k, x] of Object.entries(v.hover ?? {})) out[`link.style.hover.${k}`] = x
    for (const [k, x] of Object.entries(v.darkHover ?? {})) out[`link.style.darkHover.${k}`] = x
    for (const [k, x] of Object.entries(FOCUS)) out[`link.style.focus.${k}`] = x
    return out
  }
  const WORDS = 'Hello! How can I help you today?'
  const content = (id: string, words: string): Node => ({
    ...textNode(id, 'Content', words, {}),
    style: { base: { ...body, width: 'fit', maxWidth: pct(100), minWidth: px(0), overflow: 'clip', ...VARIANTS.default.content.base }, dark: {} },
  })
  // The link look's content: a button (an <a> with a link). `[button]:text-left`: the label is left-aligned.
  const link = (): Node => ({
    id: 'link',
    kind: 'button',
    name: 'Content',
    slot: {},
    props: { label: WORDS, link: { page: '/' } },
    style: { base: { ...body, width: 'fit', maxWidth: pct(100), minWidth: px(0), overflow: 'clip', textAlign: 'start', transition: { what: 'colour', ms: 150, ease: 'smooth' }, ...VARIANTS.default.content.base }, hover: { ...VARIANTS.default.hover }, darkHover: {}, focus: { ...FOCUS }, dark: {} },
  })

  // Reactions: the 3 px ring is the card's colour; `bottom end` is the default side and align.
  const reactions = (children: Node[], extra: Decl = {}): Node => ({
    id: 'reactions',
    kind: 'row',
    name: 'Reactions',
    slot: {},
    style: {
      base: { hidden: true, position: 'absolute', z: 10, inset: { bottom: px(0), right: px(12) }, move: { x: px(0), y: pct(75) }, width: 'fit', gap: 4, align: 'center', justify: 'center', radius: 999, bg: c('muted'), padding: [2, 6, 2, 6], size: 14, lineHeight: 20 / 14, shadow: [ring(c('card'))], ...extra },
      ...phoneRow,
    },
    children,
  })
  const emoji = (id: string, words: string, extra: Decl = {}): Node => textNode(id, 'Reaction', words, { size: 14, lineHeight: 20 / 14, ...extra }, 'span')

  const bubbleOf = (n: number, middle: Node, tail: Node[] = []): Node => ({
    id: bubbleId(n),
    kind: 'column',
    name: 'Bubble',
    // `w-fit max-w-[80%]` at the start: with no align of its own, a `centreMaxWidth` site puts a max-width column in the middle (centred-site.spec); `align` end's `place` still wins
    slot: { align: 'start' },
    style: { base: { position: 'relative', gap: 4, width: 'fit', minWidth: px(0), maxWidth: pct(80) } },
    children: [middle, ...tail],
  })
  const root = (children: Node[]): Node => ({ id: 'root', kind: 'column', name: 'Bubble', slot: {}, style: { base: { gap: 8, minWidth: px(0) } }, children })

  const reactionsDefault = (): Node => reactions([emoji('r1', '\u{1F44D}'), { ...emoji('r2', '\u{1F62E}'), style: { base: { size: 14, lineHeight: 20 / 14, hidden: true } } }])
  // BubbleReactions holding a button: `has-[button]:p-0`; the button is shadcn's ghost xs (R6). A button with no link compiles to an <a> with no href on a site: the link defaults to the home page.
  const confirm = (): Node => ({
    ...reactions([{ id: 'action', kind: 'button', name: 'Action', slot: {}, props: { label: 'Yes, run it', link: { page: '/' } }, style: styleOf('ghost', 'xs') }], { hidden: false, padding: 0 }),
  })
  const block: BlockDef = {
    id: 'shadcn.bubble',
    version: 3,
    name: 'Bubble',
    category: 'content',
    guide:
      'A chat bubble. Looks: default, link (content is a button: hover, focus; text is linkLabel and link, not text), group (three bubbles) and confirm (reactions hold a button). Settings: text, variant (default, secondary, muted, tinted, outline, ghost, destructive), align, reactions (show) with reaction, reaction2, side, reactionAlign. Safe in a surface: column, text, row (button for link and confirm) and shadcn.bubble.',
    looks: [
      { id: 'default', name: 'Default', tree: root([bubbleOf(1, content('content', WORDS), [reactionsDefault()])]) },
      { id: 'link', name: 'Link', tree: root([bubbleOf(1, link(), [reactionsDefault()])]) },
      {
        id: 'group',
        name: 'Group',
        tree: root([
          bubbleOf(1, content('content', 'You tell me!')),
          bubbleOf(2, content('content2', 'It worked yesterday. You broke it!')),
          bubbleOf(3, content('content3', 'Find the bug and fix it.'), [reactionsDefault()]),
        ]),
      },
      { id: 'confirm', name: 'Confirm', tree: root([bubbleOf(1, content('content', 'Are you sure I can run this command?'), [confirm()])]) },
    ],
    settings: [
      { key: 'text', label: 'Text', type: 'text', actions: [{ do: 'set', path: 'content.props.runs' }] },
      { key: 'linkLabel', label: 'Link label', type: 'text', actions: [{ do: 'set', path: 'link.props.label' }] },
      { key: 'link', label: 'Link', type: 'link', actions: [{ do: 'set', path: 'link.props.link' }] },
      { key: 'variant', label: 'Variant', type: 'select', options: labels(VARIANTS), actions: [{ do: 'choose', options: chooseOf(Object.fromEntries(Object.entries(VARIANTS).map(([k, v]) => [k, writesOf(v)]))), default: 'default' }] },
      {
        key: 'align',
        label: 'Align',
        type: 'select',
        options: [{ label: 'Start', value: 'start' }, { label: 'End', value: 'end' }],
        actions: [{ do: 'choose', options: chooseOf({ start: {}, end: Object.fromEntries(N.map((n) => [`${bubbleId(n)}.style.base.place`, 'end'])) }), default: 'start' }],
      },
      { key: 'reactions', label: 'Reactions', type: 'select', options: [{ label: 'Hide', value: '' }, { label: 'Show', value: 'show' }], actions: [{ do: 'show', nodes: ['reactions'] }] },
      { key: 'reaction', label: 'Reaction', type: 'text', actions: [{ do: 'set', path: 'r1.props.runs' }] },
      { key: 'reaction2', label: 'Second reaction', type: 'text', actions: [{ do: 'set', path: 'r2.props.runs' }] },
      { key: 'moreReactions', label: 'Second reaction shown', type: 'select', options: [{ label: 'Hide', value: '' }, { label: 'Show', value: 'show' }], actions: [{ do: 'show', nodes: ['r2'] }] },
      {
        key: 'side',
        label: 'Reactions side',
        type: 'select',
        options: [{ label: 'Top', value: 'top' }, { label: 'Bottom', value: 'bottom' }],
        actions: [{ do: 'choose', options: chooseOf({ top: { 'reactions.style.base.inset.top': px(0), 'reactions.style.base.move.y': pct(-75) }, bottom: { 'reactions.style.base.inset.bottom': px(0), 'reactions.style.base.move.y': pct(75) } }), default: 'bottom' }],
      },
      {
        key: 'reactionAlign',
        label: 'Reactions align',
        type: 'select',
        options: [{ label: 'Start', value: 'start' }, { label: 'End', value: 'end' }],
        actions: [{ do: 'choose', options: chooseOf({ start: { 'reactions.style.base.inset.left': px(12) }, end: { 'reactions.style.base.inset.right': px(12) } }), default: 'end' }],
      },
      { key: 'actionLabel', label: 'Action label', type: 'text', actions: [{ do: 'set', path: 'action.props.label' }] },
      { key: 'actionLink', label: 'Action link', type: 'link', actions: [{ do: 'set', path: 'action.props.link' }] },
    ],
  }

  return { VARIANTS, writesOf, content, bubbleOf, block }
}

const newYork = bubbleKit('new-york')
export const bubbleBlock: BlockDef = newYork.block
