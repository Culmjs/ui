import type { BlockDef, Color, Node } from '@culmjs/core'
import { c, DESTRUCTIVE_TINT } from '../palette.ts'
import { chooseOf, labels, merged, paths, type Layers } from './style.ts'

// shadcn.button: shadcn v4 (new-york) button.tsx at c666d3cf, variant x size. Every number is one of its Tailwind classes (h-9 is 36, gap-1.5 is 6, text-sm is 14 over 20).
// ring-[3px] ring-ring/50: a 3 px shadow layer, after the xs shadow where there is one.
const ring = (color: Color) => ({ x: 0, y: 0, blur: 0, spread: 3, color })
const xs = { style: 'shadcn-shadow-xs' }
const tint = DESTRUCTIVE_TINT

// Each variant writes every path it owns; a path another variant writes and this one does not is cleared when the variant is chosen.
// Core's `dark` layer is written after the state layers at the same weight, so a property set there cannot also change on hover or focus: the dark cells of outline, ghost and destructive that need it are gaps (SOURCE.md, Gaps).
const variants: Record<string, Layers> = {
  default: {
    base: { bg: c('primary'), color: c('primary-foreground') },
    hover: { bg: c('primary-90') },
    focus: { shadow: [ring(c('ring-50'))] },
  },
  secondary: {
    base: { bg: c('secondary'), color: c('secondary-foreground') },
    hover: { bg: c('secondary-80') },
    focus: { shadow: [ring(c('ring-50'))] },
  },
  // dark:border-input is `input` in both schemes (light --border and --input are one value), so the border colour needs no dark layer at rest.
  outline: {
    base: { bg: c('background'), color: c('foreground'), border: { width: 1, color: c('input') }, shadow: xs },
    hover: { bg: c('accent'), color: c('accent-foreground') },
    focus: { borderColor: c('ring'), shadow: [ring(c('ring-50')), xs] },
    // in dark, dark:border-input comes after focus-visible:border-ring at the same weight, so the border stays `input` on focus; a dark layer is written after the focus layer, the same
    dark: { bg: c('input-30'), borderColor: c('input') },
  },
  ghost: {
    base: { color: c('foreground') },
    hover: { bg: c('accent'), color: c('accent-foreground') },
    focus: { shadow: [ring(c('ring-50'))] },
  },
  destructive: {
    base: { bg: c('destructive'), color: '#ffffff' },
    hover: { bg: tint[90].light },
    focus: { shadow: [ring(tint[20].light)] },
    dark: { bg: tint[60].dark },
  },
  link: {
    base: { color: c('primary'), underlineOffset: 4 },
    hover: { underline: true },
    focus: { shadow: [ring(c('ring-50'))] },
  },
}

/** A variant's layers (shared with the blocks that write a button's variant). */
export const variantLayers = (v: string): Layers => variants[v]
export const VARIANTS = Object.keys(variants)

const tall = (h: number, px: number, gap: number, size: number, line: number): Layers => ({
  base: { width: 'fit', height: { n: h, unit: 'px' }, padding: [0, px, 0, px], gap, size, lineHeight: line / size },
})
const square = (n: number, size: number, line: number): Layers => ({
  base: { width: { n, unit: 'px' }, height: { n, unit: 'px' }, padding: 0, gap: 8, size, lineHeight: line / size },
})
// An icon size draws its svg at 1em, so its font size is the svg's: size-4 is 16, size-3 is 12.
const sizes: Record<string, Layers> = {
  default: { base: { ...tall(36, 16, 8, 14, 20).base, padding: [8, 16, 8, 16] } },
  xs: tall(24, 8, 4, 12, 16),
  sm: tall(32, 12, 6, 14, 20),
  lg: tall(40, 24, 8, 14, 20),
  icon: square(36, 16, 20),
  'icon-xs': square(24, 12, 16),
  'icon-sm': square(32, 16, 20),
  'icon-lg': square(40, 16, 20),
}

// transition-all: Tailwind's default 150 ms over cubic-bezier(0.4,0,0.2,1), which is core's `smooth` (style/decl.ts EASES).
const transition = { what: 'all', ms: 150, ease: 'smooth' } as const

/** The style of a button: rounded-md corners (8 px, not the look's), a centred row, the variant, then the size. Shared with the buttons of other blocks. */
// `dark` is always present, empty where the variant sets nothing there: choosing a variant clears paths but leaves the layer, so the tree must start with it.
export const styleOf = (variant = 'default', size = 'default'): NonNullable<Node['style']> =>
  structuredClone(merged({ base: { weight: 500, radius: 8, justify: 'center', align: 'center', nowrap: true, transition }, dark: {} }, variants[variant], sizes[size]))

/** The default variant at the default size, shared with the submit button of shadcn.form and the action of shadcn.card. */
export const buttonStyle = styleOf()

const options = (o: Record<string, Layers>) => chooseOf(Object.fromEntries(Object.entries(o).map(([k, l]) => [k, paths(l)])))
// An icon size is a square for one svg: it writes iconOnly (the label stays for a screen reader) and a star to draw; every other size clears both.
// A `choose` clears every path any of its options writes before it writes the chosen one (core registry/actions.ts:124), so any size change clears the icon: plain data cannot write "star only if empty". The Icon setting sets it again.
// The star is a second action, not part of the first: a setting reads back from its first action, so a button whose icon was changed still reads as its icon size.
const iconOf = (k: string) => k.startsWith('icon')
const sizeOptions = chooseOf(Object.fromEntries(Object.entries(sizes).map(([k, l]) => [k, { ...paths(l), ...(iconOf(k) ? { '$root.props.iconOnly': true } : {}) }])))
const starOptions = chooseOf(Object.fromEntries(Object.keys(sizes).map((k) => [k, iconOf(k) ? { '$root.props.icon': 'star' } : {}])))
// core's interface icons (compile/icons.ts; the table is not exported), without the brand glyphs
export const ICON_NAMES = [
  'copy', 'mail', 'rss', 'link', 'external', 'download', 'file', 'calendar', 'map-pin', 'book', 'users', 'award', 'phone', 'globe', 'arrow-right', 'chevron-down', 'menu', 'close', 'home', 'lock', 'help-circle', 'newspaper', 'search', 'sun', 'moon', 'printer', 'eye', 'user', 'chevron-up', 'chevron-right', 'chevron-left', 'check', 'plus', 'minus', 'star', 'heart', 'message-circle', 'bell', 'settings', 'clock', 'image', 'video', 'music', 'code', 'terminal', 'briefcase', 'graduation-cap', 'flask-conical', 'quote', 'info', 'alert-circle',
]

export const button: BlockDef = {
  id: 'shadcn.button',
  version: 1,
  name: 'Button',
  category: 'actions',
  guide:
    'A button as shadcn draws it. Settings: label, link, variant (default, secondary, outline, ghost, destructive, link), size (default, xs, sm, lg, icon, icon-xs, icon-sm, icon-lg) and icon (a core icon name). A default button is 36 px tall. An icon size is a square for one icon: it draws a star and no visible label, which becomes its name for screen readers. A size change clears the icon: choose the size first, then the icon. With no link it is a <button>.',
  looks: [
    {
      id: 'default',
      name: 'Default',
      tree: {
        id: 'root',
        kind: 'button',
        name: 'Button',
        slot: {},
        props: { label: 'Button' },
        style: buttonStyle,
      },
    },
  ],
  settings: [
    {
      key: 'label',
      label: 'Label',
      type: 'text',
      actions: [{ do: 'set', path: '$root.props.label' }],
    },
    {
      key: 'link',
      label: 'Link',
      type: 'link',
      actions: [{ do: 'set', path: '$root.props.link' }],
    },
    {
      key: 'variant',
      label: 'Variant',
      type: 'select',
      options: labels(variants),
      actions: [{ do: 'choose', options: options(variants), default: 'default' }],
    },
    {
      key: 'size',
      label: 'Size',
      type: 'select',
      options: labels(sizes),
      actions: [
        { do: 'choose', options: sizeOptions, default: 'default' },
        { do: 'choose', options: starOptions, default: 'default' },
      ],
    },
    // An icon size sets star; this changes it, and a button of any size draws the icon before its label.
    {
      key: 'icon',
      label: 'Icon',
      type: 'select',
      options: [{ label: 'none', value: '' }, ...ICON_NAMES.map((value) => ({ label: value, value }))],
      actions: [{ do: 'set', path: '$root.props.icon', unsetWhenEmpty: true }],
    },
  ],
}
