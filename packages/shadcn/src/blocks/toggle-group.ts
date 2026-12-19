import type { BlockDef, Decl, Node, Setting, SettingFn } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { baseSize, TOGGLE_VARIANTS, toggleValues, type ToggleSize, type ToggleVariant } from '../styles/toggle.ts'
import { iconShape } from './icon-shape.ts'
import { stateDecl, toggleStyle } from './toggle.ts'
import { chooseOf, labels } from './style.ts'

// shadcn.toggle-group: shadcn v4 (new-york) toggle-group.tsx at c666d3cf, and Base's with .cn-toggle-group*: a row of icon-only toggles that share a variant and a size.
// The kit's group is three icon items. Looks: `multiple` (each item is on or off by itself) and `single` (the group holds one value: a click on an item selects it and clears the others; it cannot be clicked off again: gap toggle-group-deselect), both joined (spacing 0: the items touch, only the outer corners are round, an outline item's left border is the previous item's right), and `spaced` (spacing 2: eight pixels between, every item a toggle of its own).
// An item has no text: its width is `px-3` (new-york) or `px-2` joined and `px-2.5` spaced (nova, rhea) around the 16 px icon (shadcn: `w-auto min-w-0`, so the toggle's own `min-w-*` gives way in new-york; nova and rhea keep it).
// An item holds an icon or a label (settings `icons` and `label1` to `label3`), not both (the icon is absolute, and the padding that makes room for it is a toggle's `has` layer, not an item's): gap toggle-group-item-label. Not drawn: a vertical group (nova's `data-vertical`, gap toggle-group-vertical).
const px = (n: number) => ({ n, unit: 'px' as const })
export const GROUP_LOOKS = ['multiple', 'single', 'spaced', 'disabled'] as const
export type GroupLook = (typeof GROUP_LOOKS)[number]
const ITEMS = [1, 2, 3] as const
const ICONS = ['bold', 'italic', 'underline'] as const

/** The item's horizontal padding: new-york px-3 either way, nova and rhea px-2 joined and px-2.5 apart. */
const padOf = (style: StyleName, joined: boolean) => (style === 'new-york' ? 12 : joined ? 8 : 10)

/** The style of item `i` (0 to 2) of a group. */
export function itemStyle(style: StyleName, variant: ToggleVariant, size: ToggleSize, look: GroupLook, i: number, when: { state: string; is: string }): NonNullable<Node['style']> {
  const joined = look !== 'spaced'
  const v = toggleValues[style]
  const first = i === 0
  const last = i === ITEMS.length - 1
  const s = structuredClone(toggleStyle(style, variant, size, when)) as NonNullable<Node['style']>
  const base = s.base as Decl & Record<string, unknown>
  const pad = padOf(style, joined)
  base.padding = [0, pad, 0, pad]
  // new-york `w-auto min-w-0`; nova and rhea keep the toggle's own min-w
  if (style === 'new-york') base.minWidth = px(0)
  if (joined) {
    const r = v.radius
    base.radius = [first ? r : 0, last ? r : 0, last ? r : 0, first ? r : 0]
    // new-york `data-[spacing=0]:shadow-none`; its focus ring has no xs shadow under it either
    if (style === 'new-york' && variant === 'outline') {
      delete base.shadow
      s.focus = { ...s.focus, shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: c('ring-50') }] }
    }
    // `data-[spacing=0]:data-[variant=outline]:border-l-0`, but the first item's border-l
    if (variant === 'outline' && !first) base.borderWidth = [1, 1, 1, 0]
  }
  // the icon is behind the label, so the padding at its side holds it: the item is `pad + 16 + pad` wide (a hidden icon, the words, has no such layer)
  const t = v.sizes[baseSize(size)]
  s.has = [{ child: 'shape' as const, decl: { padding: [0, pad, 0, pad + t.icon] as [number, number, number, number] } }]
  return s
}

/** Where item `i`'s icon starts, from its padding box: at the padding, or centred where the style's `min-w` makes the item wider (nova and rhea lg: 36 against 8 + 16 + 8); the item's own borders are outside the padding box. */
export const iconX = (style: StyleName, variant: ToggleVariant, size: ToggleSize, look: GroupLook, i: number): number => {
  const t = toggleValues[style].sizes[baseSize(size)]
  const pad = padOf(style, look !== 'spaced')
  const borders = variant !== 'outline' ? 0 : look === 'spaced' || i === 0 ? 2 : 1
  return style === 'new-york' ? pad : Math.max(pad, (t.minW - borders - t.icon) / 2)
}

/** Where the icon starts down from the padding box, which is inside the outline's 1 px border. */
const iconY = (style: StyleName, variant: ToggleVariant, size: ToggleSize) => (toggleValues[style].sizes[baseSize(size)].h - toggleValues[style].sizes[baseSize(size)].icon) / 2 - (variant === 'outline' ? 1 : 0)

/** The icon of item `i`. */
const itemIcon = (style: StyleName, variant: ToggleVariant, size: ToggleSize, look: GroupLook, i: number): Node => {
  const t = toggleValues[style].sizes[baseSize(size)]
  return iconShape(`ic${i + 1}`, ICONS[i], iconX(style, variant, size, look, i), iconY(style, variant, size), t.icon)
}

const tree = (style: StyleName, look: GroupLook, variant: ToggleVariant = 'default', size: ToggleSize = 'default'): Node => {
  const single = look === 'single'
  const when = (i: number) => ({ state: `pressed${i + 1}`, is: 'on' })
  return {
    id: 'root',
    kind: 'row',
    name: 'Toggle group',
    slot: {},
    // the three items' states are the group's: an item's trigger may only set a state of its own or of a node above it
    state: ITEMS.map((n) => stateDecl(`pressed${n}`, 'off')),
    // a row stacks its children on a phone unless told
    style: { base: { width: 'fit', align: 'center', gap: look === 'spaced' ? 8 : 0 }, phone: { direction: 'row' } },
    children: ITEMS.map((n) => {
      const i = n - 1
      return {
        id: `i${n}`,
        kind: 'button',
        name: `Item ${n}`,
        slot: {},
        props: { label: '' },
        on: look === 'disabled' ? [] : single ? ITEMS.map((j) => ({ on: 'click' as const, do: { set: `pressed${j}`, to: j === n ? 'on' : 'off' } })) : [{ on: 'click' as const, do: { toggle: `pressed${n}` } }],
        style: look === 'disabled' ? { ...itemStyle(style, variant, size, look, i, when(i)), base: { ...itemStyle(style, variant, size, look, i, when(i)).base, opacity: 0.5 } } : itemStyle(style, variant, size, look, i, when(i)),
        children: [itemIcon(style, variant, size, look, i)],
      } as Node
    }),
  } as Node
}

/** A group's variant, size and spacing as its tree holds them now: the border says the variant, an item's height the size, a gap the spacing. */
const configOf = (style: StyleName, root: Node): { variant: ToggleVariant; size: 'default' | 'sm' | 'lg'; look: GroupLook } => {
  const first = root.children?.[0]
  const h = (first?.style?.base?.height as { n: number } | undefined)?.n
  const sizes = toggleValues[style].sizes
  return {
    variant: first?.style?.base?.border === undefined ? 'default' : 'outline',
    size: (['sm', 'lg'] as const).find((k) => sizes[k].h === h) ?? 'default',
    look: ((root.style?.base?.gap as number | undefined) ?? 0) > 0 ? 'spaced' : 'multiple',
  }
}

/** The group with `variant` and `size`: every item's style and its icon's place rebuilt from the style's numbers, its click, its half opacity (disabled) and its hidden icon kept. A choose cannot do this: the padding that holds the icon and the border of the item that is not first depend on the spacing and on the size together. */
const restyle = (style: StyleName, root: Node, variant: ToggleVariant, size: 'default' | 'sm' | 'lg'): Node => {
  const { look } = configOf(style, root)
  const t = toggleValues[style].sizes[size]
  for (const [i, item] of (root.children ?? []).entries()) {
    const opacity = item.style?.base?.opacity
    item.style = itemStyle(style, variant, size, look, i, { state: `pressed${i + 1}`, is: 'on' })
    if (opacity !== undefined) item.style.base!.opacity = opacity
    const icon = item.children![0]
    icon.placement = { mode: 'behind', x: iconX(style, variant, size, look, i), y: iconY(style, variant, size) }
    icon.style!.base!.width = px(t.icon)
    icon.style!.base!.height = px(t.icon)
  }
  return root
}
const fn = (pick: 'variant' | 'size', style: StyleName): SettingFn => ({
  read: (root) => configOf(style, root)[pick],
  apply: (root, value) => {
    const c = configOf(style, root)
    return restyle(style, root, pick === 'variant' ? (String(value) as ToggleVariant) : c.variant, pick === 'size' ? (String(value) as 'default' | 'sm' | 'lg') : c.size)
  },
})
/** The two settings that rebuild the items (`fn` settings): registered by the plug-in under these names. */
export const groupSettingFns = (style: StyleName): Record<string, SettingFn> => ({ 'shadcn.toggle-group.variant': fn('variant', style), 'shadcn.toggle-group.size': fn('size', style) })

export function toggleGroupKit(style: StyleName): BlockDef {
  return {
    id: 'shadcn.toggle-group',
    version: 1,
    name: 'Toggle group',
    category: 'actions',
    guide: `A row of three icon toggles as shadcn's ToggleGroup (core's states runtime, a script: site only). Looks: multiple (each item on or off), single (one selected at a time), spaced (eight pixels between the items) and disabled (half opaque, no click). Settings: label1 to label3 (empty: icon only), icons (show or hide: a label and an icon are not drawn together), variant (${TOGGLE_VARIANTS.join(', ')}) and size (default, sm, lg). Not drawn: a vertical group, an item with a label beside its icon.`,
    looks: GROUP_LOOKS.map((id) => ({ id, name: id, tree: tree(style, id) })),
    settings: [
      ...ITEMS.map((n): Setting => ({ key: `label${n}`, label: `Label ${n}`, type: 'text', actions: [{ do: 'set', path: `i${n}.props.label` }] })),
      { key: 'icons', label: 'Icons', type: 'select', options: [{ label: 'show', value: 'show' }, { label: 'hide', value: 'hide' }], actions: [{ do: 'choose', options: chooseOf({ show: Object.fromEntries(ITEMS.map((n) => [`ic${n}.style.base.hidden`, false])), hide: Object.fromEntries(ITEMS.map((n) => [`ic${n}.style.base.hidden`, true])) }), default: 'show' }] },
      { key: 'variant', label: 'Variant', type: 'select', options: labels(Object.fromEntries(TOGGLE_VARIANTS.map((k) => [k, 0]))), fn: 'shadcn.toggle-group.variant' },
      { key: 'size', label: 'Size', type: 'select', options: labels({ default: 0, sm: 0, lg: 0 }), fn: 'shadcn.toggle-group.size' },
    ],
  }
}
export const toggleGroup: BlockDef = toggleGroupKit('new-york')
