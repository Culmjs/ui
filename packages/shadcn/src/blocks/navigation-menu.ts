import type { BlockDef, Color, Node, Setting } from '@culmjs/core'
import { c, TRANSPARENT } from '../palette.ts'
import { px, text } from './dialog.ts'
import type { StyleName } from '../styles/index.ts'
import { navigationMenuValues } from '../styles/navigation-menu.ts'

// shadcn.navigation-menu: shadcn's navigation menu in each style (the numbers are src/styles/navigation-menu.ts), as the docs' "With Viewport" example cut to two items: Getting started, which opens a panel of three links, and a Documentation link.
// The panel is a state panel under the list (core 1.34's anchor is not in this pack: gap menu-anchor): position absolute, top 100% + the style's gap, left 0 (shadcn's viewport is `absolute top-full left-0` under the root; rhea's popup is aligned to the first trigger, which is also the root's left edge).
// The trigger is a button that toggles the menu's state; its chevron turns 180 degrees in 300 ms (`transition duration-300 group-data-[state=open]:rotate-180`). The panel opens with a zoom from 90% (new-york's viewport `zoom-in-90` in 150 ms, nova's in 100 ms; rhea's popup scales from 90% and fades in over 350 ms), on core's `out` curve.
// No arrow keys, Escape or outside click (core 1.35 is not in this pack: gaps menu-keys, menu-dismiss), no hover to open, no sliding between items (data-motion) and no indicator: the example has one panel.

// [id, title, words]: the ids are the setting paths and stay when a link is added
const LINKS: [string, string, string][] = [
  ['introduction', 'Introduction', 'Re-usable components built with Tailwind CSS.'],
  ['installation', 'Installation', 'How to install dependencies and structure your app.'],
  ['typography', 'Typography', 'Styles for headings, paragraphs, lists...etc'],
]

/** lucide chevron-down (stroke 2, round caps and joins, 24-unit view) as two filled capsules: a shape's stroke has butt caps */
const capsule = (a: [number, number], b: [number, number]) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy)
  const nx = (-dy / l), ny = dx / l
  const f = (n: number) => Number(n.toFixed(4))
  const p = (x: number, y: number) => `${f(x)} ${f(y)}`
  return `M ${p(a[0] + nx, a[1] + ny)} L ${p(b[0] + nx, b[1] + ny)} A 1 1 0 0 0 ${p(b[0] - nx, b[1] - ny)} L ${p(a[0] - nx, a[1] - ny)} A 1 1 0 0 0 ${p(a[0] + nx, a[1] + ny)} Z`
}
const CHEVRON = `${capsule([6, 9], [12, 15])} ${capsule([12, 15], [18, 9])}`

export function navigationMenuKit(style: StyleName): BlockDef {
  const v = navigationMenuValues[style]
  const tone = (name: string, alpha = 1): Color => (alpha === 1 ? c(name) : { style: `shadcn-${name}`, alpha })
  const accent = v.trigger.tone === 'accent'
  const hoverFill = c(v.trigger.tone)
  const openFill = c(`${v.trigger.tone}-50`)
  const restFill = v.trigger.bg ? c('background') : TRANSPARENT
  const lift = [{ style: `shadcn-shadow-${v.panel.shadow}` }]

  const triggerBase = {
    width: 'fit' as const,
    height: px(36),
    padding: [v.trigger.py, v.trigger.px, v.trigger.py, v.trigger.px] as [number, number, number, number],
    radius: v.trigger.radius,
    bg: restFill,
    color: c('foreground'),
    size: 14,
    lineHeight: 20 / 14,
    weight: 500,
    justify: 'center' as const,
    align: 'center' as const,
    gap: 4,
    transition: { what: 'all' as const, ms: 150, ease: 'smooth' as const },
  }
  const hover = { bg: hoverFill, ...(accent ? { color: c('accent-foreground') } : {}) }
  const focus = { ...hover, outline: 'none' as const, shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: c(style === 'rhea' ? 'ring-30' : 'ring-50') }] }
  // the open fill is a flat gradient of the 50% colour, not a `bg`: a `when` layer is written after `hover`, so a `bg` would hide the hover fill, while a gradient lies over the hover layer's solid `bg` and a 50% layer over the same solid is that solid (shadcn's `data-[state=open]:hover:bg-accent`)
  const open = { gradient: { angle: 0, stops: [{ color: openFill, at: 0 }, { color: openFill, at: 100 }] }, ...(accent ? { color: c('accent-foreground') } : {}) }

  const chevron: Node = {
    id: 'chevron',
    kind: 'shape',
    name: 'Chevron',
    slot: {},
    // behind, from the end edge: the 12 px chevron sits `ml-1` (4 px) after the label, which is where the end padding (16 more than the start's) leaves room; 1 px down (`top-[1px]`)
    placement: { mode: 'behind', x: v.trigger.px, y: 13, from: 'end' },
    props: { geometry: { type: 'path', d: CHEVRON, view: [24, 24] }, fill: c('foreground') },  // no label: the chevron is the trigger's decoration, so the trigger's name is its words
    style: {
      base: { width: px(12), height: px(12), transition: { what: 'transform', ms: 300, ease: 'smooth' } },
      when: [{ state: 'menu', is: 'on', decl: { rotate: 180 } }],
    },
  }
  const trigger: Node = {
    id: 'trigger',
    kind: 'button',
    name: 'Getting started trigger',
    slot: {},
    props: { label: 'Getting started' },
    style: { base: { ...triggerBase, padding: [v.trigger.py, v.trigger.px + 16, v.trigger.py, v.trigger.px] as [number, number, number, number] }, hover, focus, when: [{ state: 'menu', is: 'on', decl: open }] },
    on: [{ on: 'click', do: { toggle: 'menu' } }],
    children: [chevron],
  }
  const docs: Node = {
    id: 'docs',
    kind: 'button',
    name: 'Documentation',
    slot: {},
    props: { label: 'Documentation', link: { page: '/' } },
    style: { base: triggerBase, hover, focus },
  }

  // a real link: core's containers take no `link`, so a transparent link button lies over the row (src/blocks/item.ts does the same), reachable by Tab, with shadcn's focus ring (`focus-visible:ring-3 ring-ring/50`) and the row's `focus:bg-muted`
  const link = ([id, title, words]: [string, string, string]): Node => ({
    id,
    kind: 'column',
    name: title,
    slot: {},
    style: {
      base: { position: 'relative', gap: v.link.gap, padding: v.link.pad, radius: v.link.radius, transition: { what: 'colour', ms: 150, ease: 'smooth' } },
      hover: { bg: hoverFill, ...(accent ? { color: c('accent-foreground') } : {}) },
      focusWithin: { bg: hoverFill, ...(accent ? { color: c('accent-foreground') } : {}) },
    },
    children: [
      text(`${id}t`, `${title} title`, 'p', title, { size: 14, lineHeight: v.link.titleLine / 14, weight: 500, margin: 0 }),
      text(`${id}d`, `${title} text`, 'p', words, { size: 14, lineHeight: v.link.textLine / 14, weight: 400, margin: 0, color: c('muted-foreground'), clampLines: 2 }),
      {
        id: `${id}link`,
        kind: 'button',
        name: `${title} link`,
        slot: {},
        props: { label: title, link: { page: '/' }, icon: 'chevron-right', iconOnly: true },
        style: {
          base: { position: 'absolute', inset: { top: px(0), right: px(0), bottom: px(0), left: px(0) }, radius: v.link.radius, color: TRANSPARENT, bg: TRANSPARENT },
          focus: { outline: 'none', shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: c(style === 'rhea' ? 'ring-30' : 'ring-50') }] },
        },
      },
    ],
  })

  const panel: Node = {
    id: 'panel',
    kind: 'column',
    name: 'Panel',
    slot: {},
    style: {
      base: {
        hidden: true,
        position: 'absolute',
        inset: { left: px(0), top: { n: 100, unit: '%' } },
        margin: [v.panel.gap, 0, 0, 0],
        z: 50,
        padding: v.panel.pad,
        radius: v.panel.radius,
        bg: c('popover'),
        color: c('popover-foreground'),
        overflow: 'clip',
        ...(v.panel.edge === 'border' ? { border: { width: 1, color: c('border') } } : {}),
        shadow: [...(v.panel.edge === 'ring' ? [{ x: 0, y: 0, blur: 0, spread: 1, color: tone('foreground', v.panel.ring.light) }] : []), ...lift],
        scale: v.panel.from,
        origin: 'top',
        ...(v.panel.fade ? { opacity: 0 } : {}),
        transition: { what: 'all', ms: v.panel.ms, ease: 'out', opening: true },
      },
      ...(v.panel.edge === 'ring' && v.panel.ring.light !== v.panel.ring.dark ? { dark: { shadow: [{ x: 0, y: 0, blur: 0, spread: 1, color: tone('foreground', v.panel.ring.dark) }, ...lift] } } : {}),
      when: [{ state: 'menu', is: 'on', decl: { hidden: false, scale: 1, ...(v.panel.fade ? { opacity: 1 } : {}) } }],
    },
    children: [{ id: 'links', kind: 'column', name: 'Links', slot: {}, style: { base: { width: px(384) } }, children: LINKS.map(link) }],
  }

  const tree = (): Node => ({
    id: 'root',
    kind: 'row',
    name: 'Navigation menu',
    slot: {},
    props: { as: 'nav' },
    state: [{ name: 'menu', values: 'on-off', initial: 'off' }],
    style: { base: { width: 'fit', position: 'relative' }, phone: { direction: 'row' } },
    children: [
      { id: 'list', kind: 'row', name: 'List', slot: {}, style: { base: { align: 'center', gap: v.list.gap }, phone: { direction: 'row' } }, children: [trigger, docs] },
      panel,
    ],
  })

  const label = (key: string, name: string, path: string): Setting => ({ key, label: name, type: 'text', actions: [{ do: 'set', path }] })
  return {
    id: 'shadcn.navigation-menu',
    version: 1,
    name: 'Navigation menu',
    category: 'navigation',
    guide:
      "shadcn's Navigation Menu (the docs' With Viewport example): a Getting started trigger that opens a panel of three links, and a Documentation link. Site only. It opens on a click only: no hover, arrow keys, Escape or click outside, and the panel is 396 px wide, wider than a phone. Settings: triggerLabel, linkLabel, introductionTo, installationTo, typographyTo (the panel's addresses).",
    // one look: a layer open at load cannot take core's anchor, so the docs and the gallery click the trigger open
    looks: [{ id: 'default', name: 'Default', tree: tree() }],
    settings: [
      label('triggerLabel', 'Trigger', 'trigger.props.label'),
      label('linkLabel', 'Link', 'docs.props.label'),
      ...LINKS.map(([id, title]): Setting => ({ key: `${id}To`, label: `${title} link`, type: 'link', actions: [{ do: 'set', path: `${id}link.props.link` }] })),
    ],
  }
}

export const navigationMenu: BlockDef = navigationMenuKit('new-york')
