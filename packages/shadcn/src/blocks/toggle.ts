import type { BlockDef, Node, Setting, SettingFn, StateDecl } from '@culmjs/core'
import { c, TRANSPARENT } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { baseSize, isIconSize, TOGGLE_SIZES, TOGGLE_VARIANTS, toggleValues, type ToggleSize, type ToggleVariant } from '../styles/toggle.ts'
import { fillPaint, fillShape, ICON_CHOICES, iconShape, LUCIDE, paint, type IconName } from './icon-shape.ts'
import { chooseOf, labels } from './style.ts'

// shadcn.toggle: shadcn v4 (new-york) toggle.tsx at c666d3cf, and Base's with the style's .cn-toggle* rules, built from the style's table (styles/toggle.ts).
// A toggle is `inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-[color,box-shadow] outline-none hover:bg-muted ... data-[state=on]:bg-accent`: a button here that holds its own state `pressed` (core's states runtime, a script),
// toggles it on click and shows the pressed look through a `when` layer, which is written after hover (as `data-[state=on]` outranks `hover:` in shadcn). Core writes `aria-expanded` on it, not `aria-pressed` (gap toggle-pressed).
// The svg is a shape stroked with currentColor (core 1.14): shadcn's icon is size-4, a button's own icon is 1em. Where the toggle holds an icon, its `has` layer (shadcn's `has-[>svg]`, core 1.27) widens the padding on the icon's side: the icon sits at `px` and the label starts 16 + gap after it.
// An outline toggle has a real 1 px border (the box is the border box, as Tailwind's is): the icon is placed from the padding box, 1 px inside it. Variant and size are `fn` settings, because where the icon sits depends on both (a `transform` for the offset rasterises the icon's edge differently from a place).
// A node has no disabled attribute: a disabled toggle is half opaque and has no trigger, so it cannot be turned on (shadcn's `disabled:pointer-events-none`; the pointer stays a hand: gap disabled-attribute).
const px = (n: number) => ({ n, unit: 'px' as const })
const ease = 'smooth' as const

/** The style of one toggle: the style's corners and transition, the variant's layers and the size's numbers. Shared with the toggle group's items. */
export function toggleStyle(style: StyleName, variant: ToggleVariant, size: ToggleSize, when: { state: string; is: string } = { state: 'pressed', is: 'on' }): NonNullable<Node['style']> {
  const v = toggleValues[style]
  const s = v.sizes[baseSize(size)]
  const vv = v.variants[variant]
  return structuredClone({
    base: {
      width: 'fit' as const,
      weight: 500,
      justify: 'center' as const,
      align: 'center' as const,
      nowrap: true,
      color: c('foreground'),
      gap: v.gap,
      size: s.font,
      lineHeight: s.line / s.font,
      radius: s.radius ?? v.radius,
      height: px(s.h),
      minWidth: px(s.minW),
      padding: [0, s.px, 0, s.px] as [number, number, number, number],
      transition: { what: v.transition.what, ms: v.transition.ms, ease },
      ...vv.base,
    },
    hover: vv.hover,
    focus: vv.focus,
    when: [{ ...when, decl: vv.on }],
    has: hasOf(style, size),
  })
}
/** shadcn's `has-[>svg]`: with an icon the padding on its side holds the icon, and the gap when a label follows it (an icon size has none), so the label starts after them. */
const hasOf = (style: StyleName, size: ToggleSize) => {
  const v = toggleValues[style]
  const s = v.sizes[baseSize(size)]
  return [{ child: 'shape' as const, decl: { padding: [0, s.px, 0, s.px + s.icon + (isIconSize(size) ? 0 : v.gap)] as [number, number, number, number] } }]
}
/** Whether an icon size's `min-w` is wider than its icon, padding and border: new-york's min-w-9 is, nova's and rhea's min-w-8 is not, so there the icon sits at the padding like a label's. */
const dominated = (style: StyleName, variant: ToggleVariant, size: ToggleSize) => {
  const s = toggleValues[style].sizes[baseSize(size)]
  return isIconSize(size) && 2 * s.px + s.icon + (variant === 'outline' ? 2 : 0) <= s.minW
}
/** Where the icon sits in the padding box, whose edge is inside the outline's 1 px border: at the padding with a label, centred in the box with none. */
const iconPlace = (style: StyleName, variant: ToggleVariant, size: ToggleSize) => {
  const s = toggleValues[style].sizes[baseSize(size)]
  const b = variant === 'outline' ? 1 : 0
  return { x: dominated(style, variant, size) ? (s.minW - 2 * b - s.icon) / 2 : s.px, y: (s.h - s.icon) / 2 - b }
}

/** The icon of a toggle. */
export const toggleIcon = (style: StyleName, variant: ToggleVariant, size: ToggleSize, id: string, name: IconName | undefined): Node => {
  const s = toggleValues[style].sizes[baseSize(size)]
  const at = iconPlace(style, variant, size)
  return iconShape(id, name, at.x, at.y, s.icon)
}

/** The hidden filled copy of the icon, placed where the icon is. */
const fillShapeOf = (style: StyleName, variant: ToggleVariant, size: ToggleSize, name: IconName | undefined): Node => {
  const s = toggleValues[style].sizes[baseSize(size)]
  const at = iconPlace(style, variant, size)
  return fillShape('icf', name ?? 'bold', at.x, at.y, s.icon, style === 'new-york')
}

/** A toggle's variant and size as its tree holds them now: the border says the variant, the height and the padding of the icon the size. */
const configOf = (style: StyleName, root: Node): { variant: ToggleVariant; size: ToggleSize } => {
  const v = toggleValues[style]
  const base = root.style?.base
  const h = (base?.height as { n: number } | undefined)?.n
  const sizeName = (['default', 'sm', 'lg'] as const).find((k) => v.sizes[k].h === h) ?? 'default'
  const pad = (root.style?.has?.[0]?.decl as { padding?: number[] } | undefined)?.padding
  const icon = !!pad && pad[3] - pad[1] === v.sizes[sizeName].icon
  return { variant: base?.border === undefined ? 'default' : 'outline', size: icon ? (sizeName === 'default' ? 'icon' : (`icon-${sizeName}` as ToggleSize)) : sizeName }
}

/** The toggle with `variant` and `size`: its style from the table and its icon's place, with its disabled opacity kept. A choose cannot do this: where the icon sits depends on the border of the variant and the width of the size together. */
const restyle = (style: StyleName, root: Node, variant: ToggleVariant, size: ToggleSize): Node => {
  const opacity = root.style?.base?.opacity
  root.style = toggleStyle(style, variant, size)
  if (opacity !== undefined) root.style.base!.opacity = opacity
  const s = toggleValues[style].sizes[baseSize(size)]
  const at = iconPlace(style, variant, size)
  // the icon and the filled one over it
  for (const shape of root.children!.filter((n) => n.kind === 'shape')) {
    shape.placement = { mode: 'behind', x: at.x, y: at.y }
    shape.style!.base!.width = px(s.icon)
    shape.style!.base!.height = px(s.icon)
  }
  pillBg(style, root)
  return root
}
const fn = (pick: 'variant' | 'size', style: StyleName): SettingFn => ({
  read: (root) => configOf(style, root)[pick],
  apply: (root, value) => {
    const c = configOf(style, root)
    return restyle(style, root, pick === 'variant' ? (String(value) as ToggleVariant) : c.variant, pick === 'size' ? (String(value) as ToggleSize) : c.size)
  },
})
/** The toggle's `fn` settings, registered by the plug-in under these names: variant and size rebuild the style, label and icon keep the button's name right. */
export const toggleSettingFns = (style: StyleName): Record<string, SettingFn> => ({ 'shadcn.toggle.variant': fn('variant', style), 'shadcn.toggle.size': fn('size', style), 'shadcn.toggle.fill': fillFn(style), 'shadcn.toggle.label': labelFn, 'shadcn.toggle.icon': iconFn(style) })

const shapes = (root: Node) => root.children!.filter((n) => n.kind === 'shape')
const iconOf = (n: Node) => ICON_CHOICES.find((k) => k !== 'none' && LUCIDE[k].d === (n.props!.geometry as { d: string }).d) ?? 'none'
/** A labelled shape is read as part of the button's name: beside words the icon has no label, alone it is the name. */
const nameShapes = (root: Node): Node => {
  for (const n of shapes(root)) n.props!.label = root.props!.label ? '' : `Toggle ${iconOf(n)}` // shadcn's aria-label of an icon-only toggle
  return root
}
const labelFn: SettingFn = {
  read: (root) => root.props?.label as string,
  apply: (root, value) => {
    root.props!.label = String(value)
    return nameShapes(root)
  },
}
/** The icon and the filled copy over it follow the choice; with `none` both hide (their paths stay: a shape with no geometry is refused) and there is nothing to fill. */
const iconFn = (style: StyleName): SettingFn => ({
  read: (root) => (shapes(root)[0].style?.base?.hidden ? 'none' : iconOf(shapes(root)[0])),
  apply: (root, value) => {
    const k = String(value) as (typeof ICON_CHOICES)[number]
    const name = k === 'none' ? 'bold' : k
    const [icon, copy] = shapes(root)
    const geometry = { type: 'path', d: LUCIDE[name].d, view: [24, 24] }
    for (const n of [icon, copy]) {
      const { stroke: _stroke, ...props } = n.props as Record<string, unknown>
      n.props = { ...props, geometry } as never
    }
    Object.assign(icon.props!, paint(name))
    Object.assign(copy.props!, fillPaint(name, style === 'new-york'))
    icon.style!.base!.hidden = k === 'none'
    if (k === 'none') {
      icon.style!.when = copy.style!.when = []
      // nothing is filled now: New York's pressed pill takes the variant's fill back (`pillBg` cleared it)
      root.style!.when![0].decl = structuredClone(toggleValues[style].variants[configOf(style, root).variant].on) as never
    }
    return nameShapes(root)
  },
})

/** The filled icon a pressed toggle shows over its icon (shadcn's `group-aria-pressed/toggle:fill-foreground`): a shape's fill is a prop a state layer cannot change, so a second, filled shape is shown by the `pressed` state. */
export const FILL_WHEN = [{ state: 'pressed', is: 'on', decl: { hidden: false } }]
// the stroked icon gives way to the filled copy while pressed (two strokes over each other would darken the edge pixels)
const ICON_WHEN = [{ state: 'pressed', is: 'on', decl: { hidden: true } }]
/** New York's pressed pill is transparent while the icon is filled (shadcn's `data-[state=on]:bg-transparent`): the `when` layer's bg, which a rebuild of the style puts back. */
const pillBg = (style: StyleName, root: Node) => {
  if (style !== 'new-york') return
  const filled = !!root.children?.find((n) => n.id.endsWith('.icf'))?.style?.when?.length
  const decl = root.style!.when![0].decl as Record<string, unknown>
  if (filled) decl.bg = TRANSPARENT
}
const fillFn = (style: StyleName): SettingFn => ({
  read: (root) => !!root.children?.find((n) => n.id.endsWith('.icf'))?.style?.when?.length,
  apply: (root, value) => {
    const fill = root.children!.find((n) => n.id.endsWith('.icf'))!
    const icon = root.children!.find((n) => n.id.endsWith('.icon'))!
    // nothing to fill when the icon is hidden
    const on = !!value && !icon.style?.base?.hidden
    fill.style!.when = on ? structuredClone(FILL_WHEN) : []
    icon.style!.when = on ? structuredClone(ICON_WHEN) : []
    const { variant } = configOf(style, root)
    root.style!.when![0].decl = structuredClone(toggleValues[style].variants[variant].on) as never
    pillBg(style, root)
    return root
  },
})

export const stateDecl = (name: string, initial: 'on' | 'off'): StateDecl => ({ name, values: 'on-off', initial })

export function toggleKit(style: StyleName): { block: BlockDef; node: (o: { id: string; label: string; variant?: ToggleVariant; size?: ToggleSize; icon?: IconName; pressed?: boolean }) => Node } {
  const node = ({ id, label, variant = 'default', size = 'default', icon = 'italic', pressed = false }: { id: string; label: string; variant?: ToggleVariant; size?: ToggleSize; icon?: IconName; pressed?: boolean }): Node => ({
    id,
    kind: 'button',
    name: 'Toggle',
    slot: {},
    props: { label },
    state: [stateDecl('pressed', pressed ? 'on' : 'off')],
    on: [{ on: 'click', do: { toggle: 'pressed' } }],
    style: toggleStyle(style, variant, size),
    children: [toggleIcon(style, variant, size, 'icon', icon), fillShapeOf(style, variant, size, icon)].map((n) => (label ? ({ ...n, props: { ...n.props, label: '' } } as Node) : n)),
  })
  const sw = (key: string, label: string, on: Record<string, unknown>, off: Record<string, unknown>): Setting => ({
    key,
    label,
    type: 'switch',
    actions: [{ do: 'choose', options: chooseOf({ true: on, false: off }), default: 'false' }],
  })
  const block: BlockDef = {
    id: 'shadcn.toggle',
    version: 1,
    name: 'Toggle',
    category: 'actions',
    guide: `A two-state button as shadcn's Toggle: it turns on and off on click, Enter and Space (core's states runtime, a script: site only). Settings: label, variant (${TOGGLE_VARIANTS.join(', ')}), size (${TOGGLE_SIZES.join(', ')}; icon sizes are for no label), icon (${ICON_CHOICES.join(', ')}), pressed (starts on) and disabled (half opaque, cannot turn on). A default toggle is ${toggleValues[style].sizes.default.h} px tall. Core writes aria-expanded for the state (gap toggle-pressed).`,
    looks: [{ id: 'default', name: 'Default', tree: node({ id: 'root', label: 'Italic' }) }],
    settings: [
      { key: 'label', label: 'Label', type: 'text', fn: 'shadcn.toggle.label' },
      { key: 'variant', label: 'Variant', type: 'select', options: labels(Object.fromEntries(TOGGLE_VARIANTS.map((k) => [k, 0]))), fn: 'shadcn.toggle.variant' },
      { key: 'size', label: 'Size', type: 'select', options: labels(Object.fromEntries(TOGGLE_SIZES.map((k) => [k, 0]))), fn: 'shadcn.toggle.size' },
      { key: 'icon', label: 'Icon', type: 'select', options: ICON_CHOICES.map((value) => ({ label: value, value })), fn: 'shadcn.toggle.icon' },
      { key: 'fill', label: 'Fill the icon when pressed', type: 'switch', fn: 'shadcn.toggle.fill' },
      sw('pressed', 'Pressed', { '$root.state': [stateDecl('pressed', 'on')] }, { '$root.state': [stateDecl('pressed', 'off')] }),
      sw('disabled', 'Disabled', { '$root.style.base.opacity': 0.5, '$root.on': [] }, { '$root.on': [{ on: 'click', do: { toggle: 'pressed' } }] }),
    ],
  }
  return { block, node }
}

export const toggle: BlockDef = toggleKit('new-york').block
