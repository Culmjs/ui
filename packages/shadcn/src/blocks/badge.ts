import type { BlockDef, Node, SettingFn } from '@culmjs/core'
import { ICON_NAMES } from './button.ts'
import { badgeValues, BADGE_VARIANTS, type BadgeVariantLayers } from '../styles/badge.ts'
import type { StyleName } from '../styles/index.ts'
import { LINK_OUTLINE } from '../palette.ts'
import { chooseOf, labels, merged, paths } from './style.ts'

// shadcn.badge: shadcn v4 (new-york) badge.tsx at c666d3cf; nova and rhea from bases/base/ui/badge.tsx (styles/badge.ts holds the numbers). Every number is one of its Tailwind classes (px-2 is 8, py-0.5 is 2, gap-1 is 4, text-xs is 12 over 16).
// A badge is a <span> that never hovers (new-york) or hovers where the class is not `[a]:` (nova, rhea: ghost, link), or an <a> (asChild with a link), which hovers. Two looks, since the two have different kinds:
// `default` (a row holding a text) and `link` (a button, which compiles to an <a> and takes the hover and focus layers).
export function badgeKit(style: StyleName): BlockDef {
  const v = badgeValues[style]
  const variants = v.variants

  // inline-flex items-center justify-center gap-1 rounded-full text-xs font-medium whitespace-nowrap: the 12 px label is 16 px tall.
  const common = { base: { radius: 999, justify: 'center', align: 'center', gap: 4, nowrap: true, size: 12, weight: 500, lineHeight: 16 / 12 }, dark: {} } as const

  // transition-[color,box-shadow] on the <a> (new-york); `transition-all` on the span and the <a> (nova, rhea). Core's `colour` is colour, fill and border, so the hover fill (which shadcn's own list leaves out) fades too: the owner's rule is that what moves animates. `all` adds the ring.
  const transition = { what: v.transition, ms: 150, ease: 'smooth' } as const

  const badgeNode: Node = {
    id: 'badge',
    kind: 'row',
    name: 'Badge',
    slot: {},
    // a row stacks its children on a phone unless told: the icon and the label stay side by side
    style: { ...structuredClone(merged(v.transition === 'all' ? { ...common, base: { ...common.base, transition } } : common, variants.default.badge)), phone: { direction: 'row' } },
    children: [
      // [&>svg]:size-3: a 12 px icon before the label, hidden and unnamed until the icon setting names one (an unnamed node keeps the setting reading empty; gap-1 is the row's 4 px; a hidden node takes no gap).
      // has-data-[icon=inline-start]:pl-1.5 (nova, rhea): the icon sits 2 px closer to the edge, a negative margin on the icon (the same pixels whatever the variant's border).
      { id: 'icon', kind: 'icon', name: 'Icon', slot: {}, props: {}, style: { base: { hidden: true, size: 12, ...(v.iconPull ? { margin: [0, 0, 0, -v.iconPull] as [number, number, number, number] } : {}) } } },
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
    style: structuredClone(merged({ ...common, base: { ...common.base, transition, ...(v.iconPull ? { padding: [1, 8, 1, 8] as [number, number, number, number] } : {}) } }, variants.default.link)),
  }
  linkNode.style!.focus = { ...linkNode.style!.focus, outline: LINK_OUTLINE }
  // An invisible wrapper: the variant's paths name the `badge` or the `link` node, and a setting skips a node its look lacks.
  const wrap = (child: Node): Node => ({ id: 'root', kind: 'row', name: 'Badge', slot: {}, style: { base: { width: 'fit' } }, children: [child] })

  const writes = (x: BadgeVariantLayers) => ({ ...paths(x.badge, 'badge'), ...paths(x.link, 'link') })

  return {
    id: 'shadcn.badge',
    version: 2,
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
        actions: [{ do: 'choose', options: chooseOf(Object.fromEntries(BADGE_VARIANTS.map((k) => [k, writes(variants[k])]))), default: 'default' }],
      },
      // [&>svg]:size-3 with gap-1. The span look has an icon node (12 px, hidden until named); the <a> is a button, which draws its icon at 1em (the 12 px font) beside the 4 px gap.
      { key: 'icon', label: 'Icon', type: 'select', options: [{ label: 'none', value: '' }, ...ICON_NAMES.map((value) => ({ label: value, value }))], fn: 'shadcn.badge.icon' }, // an fn in every style (the settings are the same in every style): Nova's and Rhea's link also writes its padding
    ],
  }
}

export const badge: BlockDef = badgeKit('new-york')

export const badgeSettingFns = (style: StyleName): Record<string, SettingFn> => {
  const pull = badgeValues[style].iconPull
  return {
    'shadcn.badge.icon': {
      read: (root) => String((root.children![0].kind === 'button' ? root.children![0].props?.icon : root.children![0].children![0].props?.name) ?? ''),
      apply: (root, value) => {
        const n = root.children![0]
        if (n.kind === 'button') {
          const { icon: _i, ...props } = n.props as Record<string, unknown>
          n.props = (value ? { ...props, icon: value } : props) as never
          if (pull) n.style!.base!.padding = [1, 8, 1, value ? 8 - pull : 8]
        } else {
          const icon = n.children![0]
          icon.props = (value ? { name: value } : {}) as never
          if (value) delete icon.style!.base!.hidden
          else icon.style!.base!.hidden = true
        }
        return root
      },
    },
  }
}
