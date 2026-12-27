import type { BlockDef, Color, Node, Setting } from '@culmjs/core'
import { c, TRANSPARENT } from '../palette.ts'
import { px, text } from './dialog.ts'
import type { StyleName } from '../styles/index.ts'
import { navigationMenuValues } from '../styles/navigation-menu.ts'

// shadcn.navigation-menu: shadcn's navigation menu in each style (the numbers are src/styles/navigation-menu.ts), as the docs' "With Viewport" example cut to two items: Getting started, which opens a panel of three links, and a Documentation link.
// The panel is core's anchored popover layer (`popover-auto`, `anchor` bottom start, gap = the style's gap) opened by the trigger's toggle-popover command and, with `openOn: 'hover'`, by the pointer resting on the trigger for 150 ms (it stays while the pointer is on the trigger or the panel or crosses between them, and closes 300 ms after both are left; a click keeps it open until Escape, a click outside or the next click): it flips at the window's edge, closes on Escape and on a click outside, and the arrow keys move between its links (`keys: arrows` on the panel, not on the list: ArrowDown on the trigger enters the panel). The panel is 396 px wide, wider than a phone, and core's anchor does not shift along the align axis (gap navigation-menu-panels).
// The root holds the state `menu`: the panel's `enter-view` and `leave-view` write it (a closed popover is not in view however it closes), and the trigger's open fill and its chevron's turn (180 degrees in 300 ms, `transition duration-300 group-data-[state=open]:rotate-180`) read it. They follow the panel, not the click: after a close they release once the closing has played (gap popup-expanded-dark). The panel opens with a zoom from 90% on core's `ease` (new-york's viewport `zoom-in-90` in 150 ms, nova's in 100 ms; rhea's popup scales from 90% and fades).
// Each link is a real link (an `<a>` laid over its row, reachable by Tab, with shadcn's focus ring). No sliding between items (data-motion) and no indicator: the example has one panel.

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
    props: { geometry: { type: 'path', d: CHEVRON, view: [24, 24] }, fill: 'currentColor' },  // the trigger's text colour, as shadcn's svg; no label: the chevron is the trigger's decoration, so the trigger's name is its words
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
    props: { label: 'Getting started', command: 'toggle-popover', opens: 'panel', openOn: 'hover' },
    style: { base: { ...triggerBase, padding: [v.trigger.py, v.trigger.px + 16, v.trigger.py, v.trigger.px] as [number, number, number, number] }, hover, focus, expanded: open },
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
      text(`${id}d`, `${title} text`, 'p', words, { size: 14, lineHeight: v.link.textLine / 14, weight: 400, margin: 0, color: c('muted-foreground'), clampLines: 2, minWidth: { n: 0, unit: 'px' } }),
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
    props: { layer: 'popover-auto', keys: 'arrows' },
    on: [{ on: 'enter-view', do: { set: 'menu', to: 'on' } }, { on: 'leave-view', do: { set: 'menu', to: 'off' } }],
    style: {
      base: {
        anchor: { side: 'bottom', align: 'start', gap: v.panel.gap },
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
        transition: { what: 'all', ms: v.panel.ms, ease: 'ease', opening: true },
      },
      ...(v.panel.edge === 'ring' && v.panel.ring.light !== v.panel.ring.dark ? { dark: { shadow: [{ x: 0, y: 0, blur: 0, spread: 1, color: tone('foreground', v.panel.ring.dark) }, ...lift] } } : {}),
      open: { scale: 1, ...(v.panel.fade ? { opacity: 1 } : {}) },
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
    style: { base: { width: 'fit' }, phone: { direction: 'row' } },
    children: [
      { id: 'list', kind: 'row', name: 'List', slot: {}, style: { base: { align: 'center', gap: v.list.gap }, phone: { direction: 'row' } }, children: [trigger, docs] },
      panel,
    ],
  })

  const label = (key: string, name: string, path: string): Setting => ({ key, label: name, type: 'text', actions: [{ do: 'set', path }] })
  return {
    id: 'shadcn.navigation-menu',
    version: 2,
    name: 'Navigation menu',
    category: 'navigation',
    guide:
      "shadcn's Navigation Menu (the docs' With Viewport example): a Getting started trigger that opens an anchored panel of three real links on a click or after the pointer rests on it, and a Documentation link. It flips at the window's edge, closes on Escape, a click outside or 300 ms after the pointer leaves; the arrow keys move between its links; the chevron turns while open. 396 px, wider than a phone. Settings: triggerLabel, linkLabel, introductionTo, installationTo, typographyTo. Site only.",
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
