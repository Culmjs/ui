import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c, SONNER_DESCRIPTION, SONNER_SHADOW, TRANSPARENT } from '../palette.ts'
import { sonnerValues } from '../styles/sonner.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { STATUS_TYPES, statusIcon } from './status-icon.ts'

// shadcn.sonner: shadcn's Sonner (new-york-v4/ui/sonner.tsx and bases/base/ui/sonner.tsx at c666d3cf, a wrapper of the `sonner` package) as one toast the page shows: a trigger button and the toast in the bottom-right corner.
// Sonner is not in the pin: the numbers are sonner 2.0.7's css (gate/reference/vendor/sonner-2.0.7.css): `[data-sonner-toast][data-styled=true]` is `padding: 16px; border: 1px solid; border-radius: var(--border-radius); box-shadow: 0 4px 12px rgba(0,0,0,.1); width: 356px; font-size: 13px; display: flex; align-items: center; gap: 6px`, the title 500 over 1.5, the description 400 over 1.4 in #3f3f3f (#e8e8e8 in dark), the icon a 16 px box at margin -3px 4px, the action `height: 24px; padding: 0 8px; border-radius: 4px; font-size: 12px; font-weight: 500` in the popover colours turned over, pushed right by `margin-left: auto`.
// Sonner enters a toast with `translateY(100%)` and opacity 0 and eases both to rest in 400 ms (`transition: transform .4s, opacity .4s`, CSS `ease`), and leaves the same way: the layer is a bar pinned to the bottom (core's `pin`; the toaster's offset 24 px, 16 px under 600 px, is the bar's padding) that moves its own height down and fades, in 400 ms `smooth` (core has no `ease`; gap sonner-ease).
// Not drawn (gaps): the stack (sonner shows up to 3, peeking and scaling), swipe to dismiss, hover to expand, the 4 s auto-dismiss (no timer), `toast.promise` (a loading toast that turns into success or error), the close button option, the rich colours option, and the bar blocking clicks along the bottom of the page while open.
const px = (n: number) => ({ n, unit: 'px' as const })
const pct = (n: number) => ({ n, unit: '%' as const })
const TYPES = ['none', ...STATUS_TYPES.filter((t) => t !== 'loading')] as const

export function sonnerKit(style: StyleName): BlockDef {
  const v = sonnerValues[style]
  const { styleOf } = buttonKit(style)
  const icons = STATUS_TYPES.filter((t) => t !== 'loading').map((t) => {
    const n = statusIcon(`ic${t}`, t, c('popover-foreground'))
    // `[data-icon]` is a 16 px box at margin -3px 4px, its svg 1 px further left
    n.style = { base: { ...n.style!.base, margin: [0, 4, 0, -3], move: { x: px(-1), y: px(0) } } }
    return n
  })

  const card: Node = {
    id: 'card',
    kind: 'row',
    name: 'Toast',
    slot: {},
    style: {
      base: {
        width: 'fill',
        maxWidth: px(356),
        place: 'end',
        gap: 6,
        padding: 16,
        align: 'center',
        radius: v.radius,
        border: { width: 1, color: c('border') },
        bg: c('popover'),
        color: c('popover-foreground'),
        shadow: [{ x: 0, y: 4, blur: 12, spread: 0, color: SONNER_SHADOW }],
        size: 13,
        lineHeight: 1.5,
      },
      phone: { direction: 'row', maxWidth: px(600) }, // sonner's mobile css: the toast is the toaster's width less its two 16 px offsets, not 356
    },
    children: [
      ...icons,
      {
        id: 'texts',
        kind: 'column',
        name: 'Content',
        slot: { grow: 1 },
        style: { base: { gap: 2 } },
        children: [
          { id: 'title', kind: 'text', name: 'Title', slot: {}, props: { level: 'p', runs: [{ text: 'Event has been created' }] }, style: { base: { size: 13, lineHeight: 1.5, weight: 500, color: c('popover-foreground'), margin: 0 } } },
          { id: 'description', kind: 'text', name: 'Description', slot: {}, props: { level: 'p', runs: [{ text: 'Sunday, December 03, 2023 at 9:00 AM' }] }, style: { base: { size: 13, lineHeight: 1.4, weight: 400, color: SONNER_DESCRIPTION.light, margin: 0 }, dark: { color: SONNER_DESCRIPTION.dark } } },
        ],
      },
      {
        id: 'action',
        kind: 'button',
        name: 'Action',
        slot: {},
        props: { label: 'Undo', command: 'hide-popover', opens: 'panel' },
        style: { base: { width: 'fit', height: px(24), padding: [0, 8, 0, 8], radius: 4, size: 12, lineHeight: 1.5, weight: 500, bg: c('popover-foreground'), color: c('popover'), cursor: 'pointer' } as never },
      },
    ],
  }

  const tree: Node = {
    id: 'root',
    kind: 'column',
    name: 'Sonner',
    slot: {},
    children: [
      { id: 'trigger', kind: 'button', name: 'Trigger', slot: {}, props: { label: 'Show Toast', command: 'show-popover', opens: 'panel' }, style: styleOf('outline') },
      {
        id: 'panel',
        kind: 'column',
        name: 'Toaster',
        slot: {},
        props: { layer: 'popover-manual' },
        style: {
          base: {
            pin: 'bottom',
            bg: TRANSPARENT,
            padding: [0, 24, 24, 24],
            overflow: 'visible',
            opacity: 0,
            move: { x: px(0), y: pct(100) },
            transition: { what: 'all', ms: 400, ease: 'smooth', opening: true },
          },
          open: { opacity: 1, move: { x: px(0), y: px(0) } },
          phone: { padding: [0, 16, 16, 16] },
        },
        children: [card],
      },
    ],
  }

  const stateWrites = (t: (typeof TYPES)[number]) => Object.fromEntries(STATUS_TYPES.filter((s) => s !== 'loading').map((s) => [`ic${s}.style.base.hidden`, s !== t]))
  const choose = Object.fromEntries(TYPES.map((t) => [t, { write: stateWrites(t), remove: [] as string[] }]))
  // sonner's `position`: the toaster's edge (pin), its offset (24 px, 16 px under 600) and where the toast enters from (translateY(100%) at the bottom, -100% at the top), and the card's side
  const POSITIONS = ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'] as const
  const positionWrites = (pos: (typeof POSITIONS)[number]) => {
    const top = pos.startsWith('top')
    const side = pos.endsWith('left') ? 'start' : pos.endsWith('center') ? 'center' : 'end'
    return {
      'panel.style.base.pin': top ? 'top' : 'bottom',
      'panel.style.base.padding': top ? [24, 24, 0, 24] : [0, 24, 24, 24],
      'panel.style.phone.padding': top ? [16, 16, 0, 16] : [0, 16, 16, 16],
      'panel.style.base.move': { x: px(0), y: pct(top ? -100 : 100) },
      'card.style.base.place': side,
    }
  }
  const text1 = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })

  return {
    id: 'shadcn.sonner',
    version: 1,
    name: 'Sonner',
    category: 'containers',
    guide:
      "shadcn's Sonner toast: a button that fades a toast in from the bottom-right corner (400 ms) with an optional status icon, title, description and Undo action; the action closes it. Site only: a surface refuses a layer. Settings: label, title, description, actionLabel, showDescription, showAction, type (none, success, info, warning, error), position (six corners and centres), open (shown at load). One toast, no stack, no timer.",
    looks: [{ id: 'default', name: 'Default', tree }],
    settings: [
      text1('label', 'Trigger label', 'trigger.props.label'),
      text1('title', 'Title', 'title.props.runs'),
      text1('description', 'Description', 'description.props.runs'),
      text1('actionLabel', 'Action label', 'action.props.label'),
      { key: 'showDescription', label: 'Description', type: 'select', options: [{ label: 'Show', value: 'show' }, { label: 'Hide', value: '' }], actions: [{ do: 'show', nodes: ['description'] }] },
      { key: 'showAction', label: 'Action button', type: 'select', options: [{ label: 'Show', value: 'show' }, { label: 'Hide', value: '' }], actions: [{ do: 'show', nodes: ['action'] }] },
      { key: 'type', label: 'Status icon', type: 'select', options: TYPES.map((t) => ({ label: t, value: t })), actions: [{ do: 'choose', options: choose, default: 'none' }] },
      { key: 'position', label: 'Position', type: 'select', options: POSITIONS.map((t) => ({ label: t, value: t })), actions: [{ do: 'choose', options: Object.fromEntries(POSITIONS.map((t) => [t, { write: positionWrites(t), remove: [] as string[] }])), default: 'bottom-right' }] },
      { key: 'open', label: 'Shown at load', type: 'switch', actions: [{ do: 'set', path: 'panel.props.open' }] },
    ],
  }
}

export const sonner: BlockDef = sonnerKit('new-york')
