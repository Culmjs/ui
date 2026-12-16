import type { BlockDef, Color, Node } from '@culmjs/core'
import { c, DESTRUCTIVE_TINT } from '../palette.ts'
import { ICON_NAMES } from './button.ts'
import { chooseOf, labels, merged, paths, type Layers } from './style.ts'

// shadcn.badge: shadcn v4 (new-york) badge.tsx at c666d3cf. Every number is one of its Tailwind classes (px-2 is 8, py-0.5 is 2, gap-1 is 4, text-xs is 12 over 16).
// A badge is a <span> that never hovers, or an <a> (asChild with a link) that does: `[a&]:hover:` is shadcn's own selector. Two looks, since the two have different kinds:
// `default` (a row holding a text) and `link` (a button, which compiles to an <a> and takes the hover and focus layers).
const tint = DESTRUCTIVE_TINT
const ring = (color: Color) => ({ x: 0, y: 0, blur: 0, spread: 3, color })
// border border-transparent: a transparent border is the same pixels as 1 px more padding (the fill paints under it). On the <a>, focus-visible:border-ring turns the border on and takes the 1 px back from the padding, so the badge does not move.
const pad: [number, number, number, number] = [3, 9, 3, 9]
const padBorder: [number, number, number, number] = [2, 8, 2, 8]
const focusFilled = (shadow: Color): Layers['focus'] => ({ border: { width: 1, color: c('ring') }, padding: padBorder, shadow: [ring(shadow)] })

// Each variant writes every path it owns on both nodes; the hover and focus layers exist on the <a> only. `text-white` is `#ffffff` (the button's too).
const WHITE = '#ffffff'
type Variant = { badge: Layers; link: Layers }
const variants: Record<string, Variant> = {
  default: {
    badge: { base: { bg: c('primary'), color: c('primary-foreground'), padding: pad } },
    link: { base: { bg: c('primary'), color: c('primary-foreground'), padding: pad }, hover: { bg: c('primary-90') }, focus: focusFilled(c('ring-50')) },
  },
  secondary: {
    badge: { base: { bg: c('secondary'), color: c('secondary-foreground'), padding: pad } },
    link: { base: { bg: c('secondary'), color: c('secondary-foreground'), padding: pad }, hover: { bg: c('secondary-90') }, focus: focusFilled(c('ring-50')) },
  },
  // dark:bg-destructive/60 is the dark layer. On the <a>, [a&]:hover:bg-destructive/90 weighs more than dark:bg-destructive/60 in shadcn (an element selector), so shadcn's dark hover shows; a dark layer is written after hover here, so it does not (gap dark-after-state).
  destructive: {
    badge: { base: { bg: c('destructive'), color: WHITE, padding: pad }, dark: { bg: tint[60].dark } },
    link: { base: { bg: c('destructive'), color: WHITE, padding: pad }, hover: { bg: tint[90].light }, focus: focusFilled(tint[20].light), dark: { bg: tint[60].dark } },
  },
  outline: {
    badge: { base: { color: c('foreground'), border: { width: 1, color: c('border') }, padding: padBorder } },
    link: {
      base: { color: c('foreground'), border: { width: 1, color: c('border') }, padding: padBorder },
      hover: { bg: c('accent'), color: c('accent-foreground') },
      focus: { borderColor: c('ring'), shadow: [ring(c('ring-50'))] },
    },
  },
  // ghost has no colour of its own: it takes the surrounding text colour. An <a> takes the page's brand colour unless told otherwise, hence `ink` on the link.
  ghost: {
    badge: { base: { padding: pad } },
    link: { base: { color: 'ink', padding: pad }, hover: { bg: c('accent'), color: c('accent-foreground') }, focus: focusFilled(c('ring-50')) },
  },
  link: {
    badge: { base: { color: c('primary'), underlineOffset: 4, padding: pad } },
    link: { base: { color: c('primary'), underlineOffset: 4, padding: pad }, hover: { underline: true }, focus: focusFilled(c('ring-50')) },
  },
}

// inline-flex items-center justify-center gap-1 rounded-full text-xs font-medium whitespace-nowrap: the 12 px label is 16 px tall.
const common: Layers = { base: { radius: 999, justify: 'center', align: 'center', gap: 4, nowrap: true, size: 12, weight: 500, lineHeight: 16 / 12 }, dark: {} }

// transition-[color,box-shadow] on the <a>. Core's `colour` is colour, background and border, so the hover fill (which shadcn's own list leaves out) fades too: the owner's rule is that what moves animates.
const transition = { what: 'colour', ms: 150, ease: 'smooth' } as const

const badgeNode: Node = {
  id: 'badge',
  kind: 'row',
  name: 'Badge',
  slot: {},
  // a row stacks its children on a phone unless told: the icon and the label stay side by side
  style: { ...structuredClone(merged(common, variants.default.badge)), phone: { direction: 'row' } },
  children: [
    // [&>svg]:size-3: a 12 px icon before the label, hidden and unnamed until the icon setting names one (an unnamed node keeps the setting reading empty; gap-1 is the row's 4 px; a hidden node takes no gap)
    { id: 'icon', kind: 'icon', name: 'Icon', slot: {}, props: {}, style: { base: { hidden: true, size: 12 } } },
    { id: 'label', kind: 'text', name: 'Label', slot: {}, props: { level: 'span', runs: [{ text: 'Badge' }] }, style: { base: { size: 12, weight: 500, lineHeight: 16 / 12 } } },
  ],
}
// The link look's <a>. Its link defaults to the home page: a button with no link compiles to an <a> with no href on a site.
const linkNode: Node = {
  id: 'link',
  kind: 'button',
  name: 'Badge link',
  slot: {},
  props: { label: 'Badge', link: { page: '/' } },
  style: structuredClone(merged({ ...common, base: { ...common.base, transition } }, variants.default.link)),
}
// An invisible wrapper: the variant's paths name the `badge` or the `link` node, and a setting skips a node its look lacks.
const wrap = (child: Node): Node => ({ id: 'root', kind: 'row', name: 'Badge', slot: {}, style: { base: { width: 'fit' } }, children: [child] })

const writes = (v: Variant) => ({ ...paths(v.badge, 'badge'), ...paths(v.link, 'link') })

export const badge: BlockDef = {
  id: 'shadcn.badge',
  version: 1,
  name: 'Badge',
  category: 'content',
  guide:
    'A short word in a pill. Variants: default, secondary, destructive, outline, ghost, link. Looks: default (a span, text in a row) and link (an <a>: hover and focus show, set its link and linkLabel; label does not reach it). Icon: a core icon name, drawn before the label on both looks. Safe in a surface: the profile needs the row, text and icon kinds (button for link) and shadcn.badge in blocks. Keep the label to a word or two.',
  looks: [
    { id: 'default', name: 'Default', tree: wrap(badgeNode) },
    { id: 'link', name: 'Link', tree: wrap(linkNode) },
  ],
  settings: [
    { key: 'label', label: 'Label', type: 'text', actions: [{ do: 'set', path: 'label.props.runs' }] },
    // the <a> label is a prop, not runs, and one setting cannot write both
    { key: 'linkLabel', label: 'Link label', type: 'text', actions: [{ do: 'set', path: 'link.props.label' }] },
    { key: 'link', label: 'Link', type: 'link', actions: [{ do: 'set', path: 'link.props.link' }] },
    {
      key: 'variant',
      label: 'Variant',
      type: 'select',
      options: labels(variants),
      actions: [{ do: 'choose', options: chooseOf(Object.fromEntries(Object.entries(variants).map(([k, v]) => [k, writes(v)]))), default: 'default' }],
    },
    // [&>svg]:size-3 with gap-1. The span look has an icon node (12 px, hidden until named); the <a> is a button, which draws its icon at 1em (the 12 px font) beside the 4 px gap.
    { key: 'icon', label: 'Icon', type: 'select', options: [{ label: 'none', value: '' }, ...ICON_NAMES.map((value) => ({ label: value, value }))], actions: [{ do: 'set', path: ['link.props.icon', 'icon.props.name'], unsetWhenEmpty: true }, { do: 'show', nodes: ['icon'] }] },
  ],
}
