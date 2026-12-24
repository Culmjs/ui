import type { Node, Setting, StateDecl } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { menuParts, type MenuRow } from './dropdown-menu.ts'
import { inputGroupKit } from './input-group.ts'
import { expandedFill } from './popup.ts'
import { chooseOf } from './style.ts'

// The message field of shadcn.ai.prompt-input and shadcn.ai.model-selector (the same form in both demos): an InputGroup (`h-auto flex-col`) of an InputGroupTextarea (`p-3`) over a `block-end` addon (`gap-2 px-2.5 pb-2`) that holds the round attach button (outline icon-sm, a plus), the two menus (outline sm buttons "GPT-5" and "Effort Medium" with a chevron, which inherit the addon's muted text, each opening a Dropdown Menu of radio items) and the round send button (default icon-sm, an arrow up, disabled until there is text).
// Built from shadcn.input-group's block-end look and shadcn.dropdown-menu's panel (menuParts), so the three styles come from those kits. Nothing is sent as inserted: every button is `type: 'button'`, and a form with no live source posts nothing; the guide says how to connect it (screens.ts CONNECT).
const px = (n: number) => ({ n, unit: 'px' as const })
const MODELS: MenuRow[] = [
  { t: 'label', text: 'OpenAI' },
  { t: 'radio', text: 'GPT-5', on: true },
  { t: 'radio', text: 'GPT-5 mini' },
  { t: 'sep' },
  { t: 'label', text: 'Anthropic' },
  { t: 'radio', text: 'Claude Sonnet 4.5' },
  { t: 'radio', text: 'Claude Haiku 4.5' },
]
const EFFORTS: MenuRow[] = [{ t: 'label', text: 'Effort' }, { t: 'radio', text: 'Low' }, { t: 'radio', text: 'Medium', on: true }, { t: 'radio', text: 'High' }]

/** InputGroupButton's round icon button: size-8 (32 px) whatever the style's button size. */
export const roundButton = (style: StyleName) => {
  const { styleOf } = buttonKit(style)
  return (id: string, name: string, label: string, variant: 'outline' | 'default', icon: 'plus' | 'arrow-up', disabled = false): Node => {
    const st = styleOf(variant, 'icon-sm')
    st.base = { ...st.base, radius: 16, minHeight: px(0), width: px(32), height: px(32), minWidth: px(32), padding: 0, ...(variant === 'outline' ? { color: c('muted-foreground') } : {}), ...(disabled ? { opacity: 0.5 } : {}) } as never
    // lucide's arrow-up is its arrow-right turned a quarter: core has no arrow-up, and the button turns with its icon (a round button looks the same turned)
    if (icon === 'arrow-up') st.base = { ...(st.base as object), rotate: -90 } as never
    return { id, kind: 'button', name, slot: {}, props: { label, type: 'button', icon: icon === 'plus' ? 'plus' : 'arrow-right', iconOnly: true, ...(disabled ? { disabled: true } : {}) } as never, style: st }
  }
}

/**
 * shadcn rings the composer for its text area only (`has-[[data-slot=input-group-control]:focus-visible]`); core cannot style the group by its child. So the text area is the box (the group's
 * fill, border, radius and shadow, and the ring on its own focus) and runs down under the addon, which is laid over its bottom padding. The sizes and places are the group's.
 */
export function ringTextarea(group: Node, ta: Node, addon: Node): void {
  type Layer = Record<string, unknown>
  const g = group.style! as Record<string, Layer>
  const t = ta.style! as Record<string, Layer>
  const { border, radius, shadow, bg, transition, ...rest } = g.base
  const pad = addon.style!.base!.padding as number[]
  const under = pad[0] + 32 + pad[2]
  const [top, right, bottom, left] = t.base.padding as number[]
  const min = (t.base.minHeight as { n: number } | undefined)?.n
  t.base = { ...t.base, border, radius, ...(shadow ? { shadow } : {}), ...(bg ? { bg } : {}), ...(transition ? { transition } : {}), padding: [top, right, bottom + under, left], ...(min ? { minHeight: px(min + under + 2) } : {}) }
  if (g.dark) t.dark = { ...t.dark, ...g.dark }
  // New York's group has no `focusWithin` (its ring is `ring-[3px]`), the text area takes it here
  // `outline-none`: the composer's own ring is what focus draws, not the browser's line round the box (core still draws one in forced colours)
  t.focus = { ...(g.focusWithin ?? { borderColor: c('ring'), shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: c('ring-50') }] }), outline: 'none' }
  group.style = { base: rest } as never
  addon.style!.base = { ...addon.style!.base, position: 'relative', margin: [-under - 1, 0, 1, 0], padding: [pad[0], pad[1] + 1, pad[2], pad[3] + 1] } as never
}

export function promptTree(style: StyleName, o: { formId: string; name: string }) {
  const { styleOf } = buttonKit(style)
  const m = menuParts(style)
  const group = inputGroupKit(style).looks!.find((l) => l.id === 'block-end')!.tree as Node
  const ta = (inputGroupKit(style).looks!.find((l) => l.id === 'textarea')!.tree as Node).children![0]
  // InputGroupTextarea with `p-3`; text-base from 768 px down and md:text-sm above (the screens' way: the control's size on `input`, the md layer for the phone)
  ta.id = 'message'
  ta.props = { name: 'message', placeholder: 'Ask the agent to change your code...' }
  ta.style = { ...ta.style, base: { ...ta.style!.base, padding: [12, 12, 12, 12], resize: 'none', fieldSizing: 'content', lineHeight: 20 / 14, input: { size: 14 }, placeholder: c('muted-foreground') }, md: { input: { size: 16 }, lineHeight: 24 / 16 } } as never
  const round = roundButton(style)
  const menu = (key: string, rows: MenuRow[], trigger: string, width: number, group_: string): Node => {
    const radios = rows.filter((r): r is MenuRow & { t: 'radio' } => r.t === 'radio')
    const states: StateDecl[] = [{ name: group_, values: radios.map((r) => m.id('', r.text)), initial: m.id('', (radios.find((r) => r.on) ?? radios[0]).text) }]
    const panel = m.panel(rows, m.at.base, m.at.open, true, states, { id: `${key}panel`, group: group_, width, closes: true })
    const st = styleOf('outline', 'sm')
    st.base = { ...st.base, radius: 16, gap: 8, height: px(32), minHeight: px(0), minWidth: 'fit', iconSize: 16, color: c('muted-foreground'), padding: [0, 12, 0, 12], ...(key === 'effort' ? { letterSpacing: 0.00085 } : {}) } as never
    return { id: `${key}menu`, kind: 'column', name: key === 'model' ? 'Model menu' : 'Effort menu', slot: {}, style: { base: { width: 'fit', minWidth: 'fit' } }, children: [{ id: `${key}trigger`, kind: 'button', name: 'Trigger', slot: {}, props: { label: trigger, type: 'button', icon: 'chevron-down', iconAfter: true, command: 'toggle-popover', opens: `${key}panel` } as never, style: { ...st, expanded: { ...(expandedFill(style).expanded ?? {}), color: c('foreground') } } as never }, panel] }
  }
  const addon: Node = {
    id: 'addon',
    kind: 'row',
    name: 'Addon',
    slot: {},
    style: { base: { width: 'fill', align: 'center', justify: 'between', gap: 8, padding: [6, 10, 8, 10], size: 14, lineHeight: 20 / 14, weight: 500, color: c('muted-foreground') }, phone: { direction: 'row' } } as never,
    children: [
      round('attach', 'Attach', 'Attach files', 'outline', 'plus'),
      { id: 'tools', kind: 'row', name: 'Tools', slot: {}, style: { base: { align: 'center', gap: 8, minWidth: 'fit' }, phone: { direction: 'row' } } as never, children: [menu('model', MODELS, 'GPT-5', 192, 'model'), menu('effort', EFFORTS, 'Effort\u2004\u2005Medium', 144, 'effort'), round('send', 'Send', 'Send', 'default', 'arrow-up', true)] },
    ],
  }
  group.children = [ta, addon]
  group.name = 'Prompt'
  ringTextarea(group, ta, addon)
  return { id: 'root', kind: 'form', name: o.name, slot: {}, props: { formId: o.formId }, style: { base: { width: 'fill' } }, children: [group] } as Node
}
export const promptSettings = (style: StyleName): Setting[] => {
  const m = menuParts(style)
  const set = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })
  // a menu's words: a label is a text (runs), a radio item is a button (label), both named by their first words
  const rows = (rs: MenuRow[], k: string): Setting[] => {
    let n = 0
    return rs.flatMap((r): Setting[] => {
      if (r.t === 'label') return [set(`${k}Group${++n}`, `${k} menu: heading ${r.text}`, `${m.id('lab', r.text)}.props.runs`)]
      if (r.t === 'radio') return [set(`${k}${++n}`, `${k} menu: ${r.text}`, `${m.id('t', r.text)}.props.label`)]
      return []
    })
  }
  return [
    { key: 'placeholder', label: 'Placeholder', type: 'text', actions: [{ do: 'set', path: 'message.props.placeholder' }] },
    set('attach', 'Attach button name', 'attach.props.label'),
    set('model', 'Model button words', 'modeltrigger.props.label'),
    set('effort', 'Effort button words', 'efforttrigger.props.label'),
    set('send', 'Send button name', 'send.props.label'),
    { key: 'send_state', label: 'Send button', type: 'select', options: [{ label: 'Disabled (no text yet)', value: 'disabled' }, { label: 'Enabled', value: 'enabled' }], actions: [{ do: 'choose', options: chooseOf({ disabled: { 'send.props.disabled': true, 'send.style.base.opacity': 0.5 }, enabled: { 'send.props.disabled': false, 'send.style.base.opacity': 1 } }), default: 'disabled' }] },
    ...rows(MODELS, 'model'),
    ...rows(EFFORTS, 'effort'),
  ]
}
