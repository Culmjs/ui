import type { BlockDef, Node } from '@culmjs/core'
import { chooseOf, labels, merged, paths, type Layers } from './style.ts'
import { BUTTON_SIZES, BUTTON_VARIANTS, buttonValues, type ButtonSize, type ButtonVariant, type IconSize, type TextSize } from '../styles/button.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn.button, built from the style's table (styles/button.ts).
// Every drawn button is an exact styleOf() clone (R6), and a block in a style draws that style's button.

// transition-all: Tailwind's default 150 ms over cubic-bezier(0.4,0,0.2,1), which is core's `smooth` (style/decl.ts EASES).
const transition = { what: 'all', ms: 150, ease: 'smooth' } as const

/** The pieces of the button in a style: its layers per variant and size, the style of one button, and the block. */
export type ButtonKit = {
  variants: Record<ButtonVariant, Layers>
  sizes: Record<ButtonSize, Layers>
  styleOf: (variant?: ButtonVariant, size?: ButtonSize) => NonNullable<Node['style']>
  buttonStyle: NonNullable<Node['style']>
  block: BlockDef
}
export function buttonKit(style: StyleName): ButtonKit {
  const v = buttonValues[style]
  const { variants, edge } = v
  // With an edge the box is the fill (the padding box): 2 px smaller than shadcn's border box, and a margin of the edge puts it where the border box sat.
  const inset = (n: number) => n - 2 * edge
  const tall = (s: TextSize): Layers => ({
    base: {
      width: 'fit',
      height: { n: inset(s.h), unit: 'px' },
      padding: [s.py ?? 0, s.px, s.py ?? 0, s.px],
      gap: s.gap,
      size: s.font,
      lineHeight: s.line / s.font,
      ...(edge ? { margin: edge } : {}),
      ...(s.radius ? { radius: s.radius - edge } : {}),
    },
  })
  const square = (s: IconSize): Layers => ({
    base: {
      width: { n: inset(s.n), unit: 'px' },
      height: { n: inset(s.n), unit: 'px' },
      padding: 0,
      gap: 8,
      size: s.font,
      lineHeight: s.line / s.font,
      ...(edge ? { margin: edge } : {}),
      ...(s.radius ? { radius: s.radius - edge } : {}),
    },
  })
  const sizes = Object.fromEntries(BUTTON_SIZES.map((k) => [k, 'n' in v.sizes[k] ? square(v.sizes[k] as IconSize) : tall(v.sizes[k] as TextSize)])) as Record<ButtonSize, Layers>

  /** The style of a button: the style's corners, a centred row, the variant, then the size. Shared with the buttons of other blocks. */
  // `dark` is always present, empty where the variant sets nothing there: choosing a variant clears paths but leaves the layer, so the tree must start with it.
  const styleOf = (variant: ButtonVariant = 'default', size: ButtonSize = 'default'): NonNullable<Node['style']> =>
    structuredClone(merged({ base: { weight: 500, radius: v.radius - edge, justify: 'center', align: 'center', nowrap: true, transition }, ...v.start }, variants[variant], sizes[size]))
  const buttonStyle = styleOf()

  const options = (o: Record<string, Layers>) => chooseOf(Object.fromEntries(Object.entries(o).map(([k, l]) => [k, paths(l)])))
  // An icon size is a square for one svg: it writes iconOnly (the label stays for a screen reader) and a star to draw; every other size clears both.
  // A `choose` clears every path any of its options writes before it writes the chosen one (core registry/actions.ts:124), so any size change clears the icon: plain data cannot write "star only if empty". The Icon setting sets it again.
  // The star is a second action, not part of the first: a setting reads back from its first action, so a button whose icon was changed still reads as its icon size.
  const iconOf = (k: string) => k.startsWith('icon')
  const sizeOptions = chooseOf(Object.fromEntries(Object.entries(sizes).map(([k, l]) => [k, { ...paths(l), ...(iconOf(k) ? { '$root.props.iconOnly': true } : {}) }])))
  const starOptions = chooseOf(Object.fromEntries(Object.keys(sizes).map((k) => [k, iconOf(k) ? { '$root.props.icon': 'star' } : {}])))

  const block: BlockDef = {
    id: 'shadcn.button',
    version: 2,
    name: 'Button',
    category: 'actions',
    // the numbers in a guide come from the style's table: an agent reads it, and Nova's default button is 32 px
    guide: `A button as shadcn draws it. Settings: label, link, variant (${BUTTON_VARIANTS.join(', ')}), size (${BUTTON_SIZES.join(', ')}) and icon (a core icon name). A default button is ${(v.sizes.default as TextSize).h} px tall. An icon size is a square for one icon: it draws a star and no visible label, which becomes its name for screen readers. A size change clears the icon: choose the size first, then the icon. With no link it is a <button>.`,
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
  return { variants, sizes, styleOf, buttonStyle, block }
}

// core's interface icons (compile/icons.ts; the table is not exported), without the brand glyphs
export const ICON_NAMES = [
  'copy', 'mail', 'rss', 'link', 'external', 'download', 'file', 'calendar', 'map-pin', 'book', 'users', 'award', 'phone', 'globe', 'arrow-right', 'chevron-down', 'menu', 'close', 'home', 'lock', 'help-circle', 'newspaper', 'search', 'sun', 'moon', 'printer', 'eye', 'user', 'chevron-up', 'chevron-right', 'chevron-left', 'check', 'plus', 'minus', 'star', 'heart', 'message-circle', 'bell', 'settings', 'clock', 'image', 'video', 'music', 'code', 'terminal', 'briefcase', 'graduation-cap', 'flask-conical', 'quote', 'info', 'alert-circle',
]

const newYork = buttonKit('new-york')

/** A variant's layers (shared with the blocks that write a button's variant). */
export const variantLayers = (v: ButtonVariant): Layers => newYork.variants[v]
export const VARIANTS: readonly ButtonVariant[] = BUTTON_VARIANTS
/** The New York button; a block in another style takes that style's from buttonKit. */
export const styleOf = newYork.styleOf
/** The default variant at the default size, shared with the submit button of shadcn.form and the action of shadcn.card. */
export const buttonStyle = newYork.buttonStyle
export const button: BlockDef = newYork.block
