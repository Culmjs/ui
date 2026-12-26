import type { BlockDef, Decl, Node, Setting, SettingFn } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { baseSize, TOGGLE_VARIANTS, toggleValues, type ToggleSize, type ToggleVariant } from '../styles/toggle.ts'
import { iconShape } from './icon-shape.ts'
import { stateDecl, toggleStyle } from './toggle.ts'
import { labels } from './style.ts'

// shadcn.toggle-group: shadcn v4 (new-york) toggle-group.tsx at c666d3cf, and Base's with .cn-toggle-group*: a row of icon-only toggles that share a variant and a size.
// The kit's group is three icon items. Looks: `multiple` (each item is on or off by itself) and `single` (the group holds one value: a click on an item selects it and clears the others; it cannot be clicked off again: gap toggle-group-deselect), both joined (spacing 0: the items touch, only the outer corners are round, an outline item's left border is the previous item's right), and `spaced` (spacing 2: eight pixels between, every item a toggle of its own).
// An item has no text: its width is `px-3` (new-york) or `px-2` joined and `px-2.5` spaced (nova, rhea) around the 16 px icon (shadcn: `w-auto min-w-0`, so the toggle's own `min-w-*` gives way in new-york; nova and rhea keep it).
// An item holds an icon, a label or both (settings `icons` and `label1` to `label3`): with both, the item's `has` padding holds the icon and the toggle's gap. A vertical group is Base's `data-vertical` (`flex-col items-stretch`, the first item's top and the last's bottom corners round, `border-t-0` for the others). New York's toggle-group.tsx has no orientation, so its vertical look has no reference page: it is the same column drawn with New York's numbers.
const px = (n: number) => ({ n, unit: 'px' as const })
export const GROUP_LOOKS = ['multiple', 'single', 'spaced', 'disabled', 'vertical', 'weights'] as const
export type GroupLook = (typeof GROUP_LOOKS)[number]
/** What the items show: the icon alone, the words alone, or the icon and the words. */
export type IconMode = 'show' | 'hide' | 'both'
const ITEMS = [1, 2, 3] as const
const ICONS = ['bold', 'italic', 'underline'] as const

/** The item's horizontal padding: new-york px-3 either way, nova and rhea px-2 joined and px-2.5 apart. */
const padOf = (style: StyleName, joined: boolean) => (style === 'new-york' ? 12 : joined ? 8 : 10)

/** The style of item `i` (0 to 2) of a group. */
export function itemStyle(style: StyleName, variant: ToggleVariant, size: ToggleSize, look: GroupLook, i: number, when: { state: string; is: string }, mode: IconMode = 'show'): NonNullable<Node['style']> {
  const joined = look !== 'spaced' && look !== 'weights'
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
    base.radius = look === 'vertical' ? [first ? r : 0, first ? r : 0, last ? r : 0, last ? r : 0] : [first ? r : 0, last ? r : 0, last ? r : 0, first ? r : 0]
    // new-york `data-[spacing=0]:shadow-none`; its focus ring has no xs shadow under it either
    if (style === 'new-york' && variant === 'outline') {
      delete base.shadow
      s.focus = { ...s.focus, shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: c('ring-50') }] }
    }
    // `data-[spacing=0]:data-[variant=outline]:border-l-0`, but the first item's border-l
    // `border-l-0` (`border-t-0` in a vertical group) on every item but the first
    if (variant === 'outline' && !first) base.borderWidth = look === 'vertical' ? [0, 1, 1, 1] : [1, 1, 1, 0]
  }
  // the icon is behind the label, so the padding at its side holds it: the item is `pad + 16 + pad` wide (a hidden icon, the words, has no such layer)
  const t = v.sizes[baseSize(size)]
  // (with the words after the icon, the toggle's gap too)
  s.has = [{ child: 'shape' as const, decl: { padding: [0, pad, 0, pad + t.icon + (mode === 'both' ? v.gap : 0)] as [number, number, number, number] } }]
  return s
}

/** Where item `i`'s icon starts, from its padding box: at the padding, or centred where the style's `min-w` makes the item wider (nova and rhea lg: 36 against 8 + 16 + 8); the item's own borders are outside the padding box. */
export const iconX = (style: StyleName, variant: ToggleVariant, size: ToggleSize, look: GroupLook, i: number): number => {
  const t = toggleValues[style].sizes[baseSize(size)]
  const joined = look !== 'spaced' && look !== 'weights'
  const pad = padOf(style, joined)
  const borders = variant !== 'outline' ? 0 : !joined || look === 'vertical' || i === 0 ? 2 : 1
  return style === 'new-york' ? pad : Math.max(pad, (t.minW - borders - t.icon) / 2)
}

/** Where the icon starts down from the padding box, which is inside the outline's borders: 1 px of top border, none on a vertical group's items after the first. */
const iconY = (style: StyleName, variant: ToggleVariant, size: ToggleSize, look: GroupLook, i: number) => {
  const t = toggleValues[style].sizes[baseSize(size)]
  const top = variant !== 'outline' || (look === 'vertical' && i > 0) ? 0 : 1
  return (t.h - t.icon) / 2 - top
}

/** The icon of item `i`. */
const itemIcon = (style: StyleName, variant: ToggleVariant, size: ToggleSize, look: GroupLook, i: number): Node => {
  const t = toggleValues[style].sizes[baseSize(size)]
  const n = iconShape(`ic${i + 1}`, ICONS[i], iconX(style, variant, size, look, i), iconY(style, variant, size, look, i), t.icon)
  return { ...n, props: { ...n.props, label: `Toggle ${ICONS[i]}` } } as Node // shadcn's aria-label of an icon-only item
}

// shadcn's font-weight selector (a custom example): the items are outline, large, two apart, each with its own font weight; the example's two stacked lines and its Field are not drawn: gap toggle-group-font-weight-selector
const WEIGHTS = [300, 400, 700]
const tree = (style: StyleName, look: GroupLook, variant: ToggleVariant = look === 'weights' ? 'outline' : 'default', size: ToggleSize = look === 'weights' ? 'lg' : 'default'): Node => {
  const single = look === 'single'
  const when = (i: number) => ({ state: `pressed${i + 1}`, is: 'on' })
  return {
    id: 'root',
    kind: look === 'vertical' ? 'column' : 'row',
    name: 'Toggle group',
    slot: {},
    // the three items' states are the group's: an item's trigger may only set a state of its own or of a node above it
    state: ITEMS.map((n) => stateDecl(`pressed${n}`, 'off')),
    // a row stacks its children on a phone unless told
    style: { base: { width: 'fit', align: look === 'vertical' ? 'stretch' : 'center', gap: look === 'spaced' || look === 'weights' ? 8 : 0 }, ...(look === 'vertical' ? {} : { phone: { direction: 'row' as const } }) },
    children: ITEMS.map((n) => {
      const i = n - 1
      const itemOf = (k: number) => {
        const st = itemStyle(style, variant, size, look, k, when(k), look === 'weights' ? 'hide' : 'show')
        if (look === 'disabled') st.base!.opacity = 0.5
        if (look === 'weights') st.base!.weight = WEIGHTS[k]
        return st
      }
      return {
        id: `i${n}`,
        kind: 'button',
        name: `Item ${n}`,
        slot: {},
        props: { label: look === 'weights' ? 'Aa' : '' },
        on: look === 'disabled' ? [] : single ? ITEMS.map((j) => ({ on: 'click' as const, do: { set: `pressed${j}`, to: j === n ? 'on' : 'off' } })) : [{ on: 'click' as const, do: { toggle: `pressed${n}` } }],
        style: itemOf(i),
        children: [look === 'weights' ? { ...itemIcon(style, variant, size, look, i), style: { base: { ...itemIcon(style, variant, size, look, i).style!.base, hidden: true } } } : itemIcon(style, variant, size, look, i)],
      } as Node
    }),
  } as Node
}

/** A group's variant, size, spacing and icon mode as its tree holds them now: the border says the variant, an item's height the size, a gap the spacing, a column the vertical group, the first icon's `hidden` and the item's padding the mode. */
const configOf = (style: StyleName, root: Node): { variant: ToggleVariant; size: 'default' | 'sm' | 'lg'; look: GroupLook; mode: IconMode } => {
  const first = root.children?.[0]
  const h = (first?.style?.base?.height as { n: number } | undefined)?.n
  const t = toggleValues[style]
  const pad = (first?.style?.has?.[0]?.decl as { padding?: number[] } | undefined)?.padding
  const hidden = !!first?.children?.[0]?.style?.base?.hidden
  const size = (['sm', 'lg'] as const).find((k) => t.sizes[k].h === h) ?? 'default'
  return {
    variant: first?.style?.base?.border === undefined ? 'default' : 'outline',
    size,
    look: root.kind === 'column' ? 'vertical' : first?.style?.base?.weight === WEIGHTS[0] ? 'weights' : ((root.style?.base?.gap as number | undefined) ?? 0) > 0 ? 'spaced' : 'multiple',
    mode: hidden ? 'hide' : pad && pad[3] - pad[1] > t.sizes[size].icon ? 'both' : 'show',
  }
}

/** A labelled shape is read as part of the button's name: beside words the icon has no label, alone it is the name (shadcn's aria-label). */
const iconName = (item: Node, i: number) => (item.props?.label ? '' : `Toggle ${ICONS[i]}`)
const labelFn = (i: number): SettingFn => ({
  read: (root) => root.children![i].props?.label as string,
  apply: (root, value) => {
    const item = root.children![i]
    item.props!.label = String(value)
    item.children![0].props!.label = iconName(item, i)
    return root
  },
})

/** The group with `variant`, `size` and `mode`: every item's style and its icon's place rebuilt from the style's numbers, its click, its half opacity (disabled) and its hidden icon kept. A choose cannot do this: the padding that holds the icon and the border of the item that is not first depend on the spacing, the size and the words together. */
const restyle = (style: StyleName, root: Node, variant: ToggleVariant, size: 'default' | 'sm' | 'lg', mode: IconMode): Node => {
  const { look } = configOf(style, root)
  const t = toggleValues[style].sizes[size]
  for (const [i, item] of (root.children ?? []).entries()) {
    const opacity = item.style?.base?.opacity
    item.style = itemStyle(style, variant, size, look, i, { state: `pressed${i + 1}`, is: 'on' }, mode)
    if (opacity !== undefined) item.style.base!.opacity = opacity
    if (look === 'weights') item.style.base!.weight = WEIGHTS[i]
    const icon = item.children![0]
    icon.placement = { mode: 'behind', x: iconX(style, variant, size, look, i), y: iconY(style, variant, size, look, i) }
    icon.style!.base!.width = px(t.icon)
    icon.style!.base!.height = px(t.icon)
    icon.style!.base!.hidden = mode === 'hide'
    // beside the words the icon is decoration (a labelled shape is read as part of the button's name); alone it is the name
    icon.props!.label = iconName(item, i)
  }
  return root
}
const fn = (pick: 'variant' | 'size' | 'mode', style: StyleName): SettingFn => ({
  read: (root) => configOf(style, root)[pick],
  apply: (root, value) => {
    const c = configOf(style, root)
    const v = String(value)
    return restyle(style, root, pick === 'variant' ? (v as ToggleVariant) : c.variant, pick === 'size' ? (v as 'default' | 'sm' | 'lg') : c.size, pick === 'mode' ? (v as IconMode) : c.mode)
  },
})
/** The settings that rebuild the items (`fn` settings): registered by the plug-in under these names. */
export const groupSettingFns = (style: StyleName): Record<string, SettingFn> => ({ ...Object.fromEntries(ITEMS.map((n, i) => [`shadcn.toggle-group.label${n}`, labelFn(i)])), 'shadcn.toggle-group.variant': fn('variant', style), 'shadcn.toggle-group.size': fn('size', style), 'shadcn.toggle-group.icons': fn('mode', style) })

export function toggleGroupKit(style: StyleName): BlockDef {
  return {
    id: 'shadcn.toggle-group',
    version: 1,
    name: 'Toggle group',
    category: 'actions',
    guide: `A row of three icon toggles as shadcn's ToggleGroup (core's states runtime, a script: site only). Looks: multiple (each item on or off), single (one selected at a time), spaced (eight pixels between the items), disabled (half opaque, no click) and vertical (a column: Base's orientation; New York's toggle group has none, so there it is the same column with no page to match). Settings: label1 to label3, icons (the icons, the words, or both), variant (${TOGGLE_VARIANTS.join(', ')}) and size (default, sm, lg).`,
    looks: GROUP_LOOKS.map((id) => ({ id, name: id, tree: tree(style, id) })),
    settings: [
      ...ITEMS.map((n): Setting => ({ key: `label${n}`, label: `Label ${n}`, type: 'text', fn: `shadcn.toggle-group.label${n}` })),
      { key: 'icons', label: 'Icons', type: 'select', options: [{ label: 'icons', value: 'show' }, { label: 'words', value: 'hide' }, { label: 'icons and words', value: 'both' }], fn: 'shadcn.toggle-group.icons' },
      { key: 'variant', label: 'Variant', type: 'select', options: labels(Object.fromEntries(TOGGLE_VARIANTS.map((k) => [k, 0]))), fn: 'shadcn.toggle-group.variant' },
      { key: 'size', label: 'Size', type: 'select', options: labels({ default: 0, sm: 0, lg: 0 }), fn: 'shadcn.toggle-group.size' },
    ],
  }
}
export const toggleGroup: BlockDef = toggleGroupKit('new-york')
