import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c, TRANSPARENT } from '../palette.ts'
import { toastValues } from '../styles/toast.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { STATUS_TYPES, statusIcon, type StatusType } from './status-icon.ts'

// shadcn.toast: shadcn's Base UI Toast (bases/base/ui/toast.tsx at c666d3cf) as one toast the page shows: a trigger button and the toast itself, in the corner.
// ToastViewport `fixed inset-x-4 bottom-4 max-w-sm sm:right-4 sm:w-full` holds a Toast `border bg-popover text-popover-foreground shadow-lg` (+ `.cn-toast`'s corner) around ToastContent `flex items-center gap-3 p-4`: an optional status icon (size-4), a column of title (`text-sm font-medium`) and description (`text-sm text-muted-foreground`) at `gap-1`, an outline `sm` action button and a ghost `icon-sm` close.
// The toast is a manual popover (core's layer): the trigger's `show-popover` shows it, the action and the close hide it. Base UI slides it in from `translateY(150%)` in 500 ms (`transition: transform 500ms cubic-bezier(0.22,1,0.36,1)`) and out the same way: here the layer is a bar pinned to the bottom edge (`pin: bottom` is the only core way to put a layer at a viewport edge: the browser's own popover inset is 0 and core has no `auto`), its padding is the viewport's 16 px, and the bar moves its own height down and back in the same 500 ms (`out`: core's ease list has no 0.22,1,0.36,1).
// Not drawn (gaps): the stack (toasts behind the front one peek 12 px and shrink 10% each; the kit shows one), swipe to dismiss, the 5 s auto-dismiss (no timer), `toast.promise` (loading then success), the card's focus ring, the bar blocking clicks along the bottom of the page while it is open (the viewport is `pointer-events-none`; core has no such decl), and the corner below 640 px, where `mx-auto` centres a toast between 416 and 640 px and the kit's sits right (core's phone layer ends at 600 px).
const px = (n: number) => ({ n, unit: 'px' as const })
const pct = (n: number) => ({ n, unit: '%' as const })
const TYPES = ['none', ...STATUS_TYPES] as const
const text = (id: string, name: string, words: string, base: Record<string, unknown>): Node => ({ id, kind: 'text', name, slot: {}, props: { level: 'p', runs: [{ text: words }] }, style: { base: base as never } })

export function toastKit(style: StyleName): BlockDef {
  const v = toastValues[style]
  const { styleOf } = buttonKit(style)
  const card: Node = {
    id: 'card',
    kind: 'row',
    name: 'Toast',
    slot: {},
    style: {
      base: {
        width: 'fill',
        maxWidth: px(384),
        place: 'end',
        gap: 12,
        padding: 16,
        align: 'center',
        radius: v.radius,
        border: { width: 1, color: c('border') },
        bg: c('popover'),
        color: c('popover-foreground'),
        shadow: { style: 'shadcn-shadow-lg' },
        size: 14,
        lineHeight: 20 / 14,
      },
      phone: { direction: 'row' },
    },
    children: [
      ...STATUS_TYPES.map((t) => statusIcon(`ic${t}`, t, t === 'error' ? c('destructive') : c('popover-foreground'))),
      {
        id: 'texts',
        kind: 'column',
        name: 'Text',
        slot: { grow: 1 },
        style: { base: { gap: 4 } },
        children: [
          text('title', 'Title', 'Event created', { size: 14, lineHeight: 20 / 14, weight: 500, color: c('popover-foreground'), margin: 0 }),
          text('description', 'Description', 'Sunday, December 3 at 9:00 AM', { size: 14, lineHeight: 20 / 14, weight: 400, color: c('muted-foreground') }),
        ],
      },
      { id: 'action', kind: 'button', name: 'Action', slot: {}, props: { label: 'Undo', command: 'hide-popover', opens: 'panel' }, style: styleOf('outline', 'sm') },
      {
        id: 'close',
        kind: 'button',
        name: 'Close',
        slot: {},
        props: { label: 'Close toast', command: 'hide-popover', opens: 'panel', icon: 'close', iconOnly: true },
        style: { ...styleOf('ghost', 'icon-sm'), base: { ...styleOf('ghost', 'icon-sm').base, color: c('muted-foreground') }, hover: { ...styleOf('ghost', 'icon-sm').hover, color: c('foreground') } },
      },
    ],
  }

  const tree: Node = {
    id: 'root',
    kind: 'column',
    name: 'Toast',
    slot: {},
    children: [
      { id: 'trigger', kind: 'button', name: 'Trigger', slot: {}, props: { label: 'Show Toast', command: 'show-popover', opens: 'panel' }, style: styleOf('outline') },
      {
        id: 'panel',
        kind: 'column',
        name: 'Viewport',
        slot: {},
        props: { layer: 'popover-manual' },
        style: {
          base: {
            pin: 'bottom',
            bg: TRANSPARENT,
            padding: [0, 16, 16, 16],
            overflow: 'visible',
            move: { x: px(0), y: pct(100) },
            transition: { what: 'transform', ms: 500, ease: 'out', opening: true },
          },
          open: { move: { x: px(0), y: px(0) } },
        },
        children: [card],
      },
    ],
  }

  const stateWrites = (t: (typeof TYPES)[number]) => Object.fromEntries(STATUS_TYPES.map((s) => [`ic${s}.style.base.hidden`, s !== t]))
  const choose = Object.fromEntries(TYPES.map((t) => [t, { write: stateWrites(t), remove: [] as string[] }]))
  const text1 = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })

  return {
    id: 'shadcn.toast',
    version: 1,
    name: 'Toast',
    category: 'containers',
    guide:
      "shadcn's Base UI toast: a button that slides a toast up from the bottom-right corner (500 ms), with an optional status icon, title, description, Undo action and close X. The action and the X slide it away. Site only: a surface refuses a layer. Settings: label, title, description, actionLabel, showAction, showClose, type (none, success, info, warning, error, loading), open (shown at load). One toast, no stack, no timer.",
    // the Undo action is an optional part (core's `looks[].optional`): a page without it carries none of its css (about 700 B); `actionLabel` works once it is shown
    looks: [{ id: 'default', name: 'Default', tree, optional: ['action'] }],
    settings: [
      text1('label', 'Trigger label', 'trigger.props.label'),
      text1('title', 'Title', 'title.props.runs'),
      text1('description', 'Description', 'description.props.runs'),
      { key: 'showAction', label: 'Action button', type: 'select', options: [{ label: 'Hide', value: '' }, { label: 'Show', value: 'show' }], actions: [{ do: 'choose', options: { '': { parts: [] }, show: { parts: ['action'] } }, default: '' }] },
      text1('actionLabel', 'Action label', 'action.props.label'),
      { key: 'showClose', label: 'Close X', type: 'select', options: [{ label: 'Show', value: 'show' }, { label: 'Hide', value: '' }], actions: [{ do: 'show', nodes: ['close'] }] },
      { key: 'type', label: 'Status icon', type: 'select', options: TYPES.map((t) => ({ label: t, value: t })), actions: [{ do: 'choose', options: choose, default: 'none' }] },
      { key: 'open', label: 'Shown at load', type: 'switch', actions: [{ do: 'set', path: 'panel.props.open' }] },
    ],
  }
}

export const toast: BlockDef = toastKit('new-york')
export type { StatusType }
