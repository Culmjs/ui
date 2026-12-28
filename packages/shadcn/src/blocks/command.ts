import type { BlockDef, Color, Node, Setting } from '@culmjs/core'
import { alpha, c, ringOf } from '../palette.ts'
import { inputGroupValues } from '../styles/input-group.ts'
import { commandValues } from '../styles/command.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { dialogParts } from './dialog.ts'
import { LUCIDE_SVG, toPath, type LucideName } from './lucide.ts'
import { shadowOf } from './popup.ts'

// shadcn.command: shadcn v4 command.tsx (cmdk) with the docs' demos. The tree is the whole list; the island `shadcn-command` (islands/command.ts) adds the input, the filter and the keyboard.
// Without script: the list, whole and readable, a link item followed and a dialog opened by its button; the search row is drawn and cannot be typed in.
// An item is a row: give it a `link` and Enter and a click follow it. To set a state, make its label a button with the trigger (core puts a click only on a button or a link). `disabled` makes it unreachable.
const px = (n: number) => ({ n, unit: 'px' as const })
type Decl = Record<string, unknown>
type Item = { text: string; icon?: LucideName; keys?: string; disabled?: boolean }
type Group = { heading: string; items: Item[] }

const SUGGESTIONS: Item[] = [{ text: 'Calendar', icon: 'calendar-4' }, { text: 'Search Emoji', icon: 'smile' }, { text: 'Calculator', icon: 'calculator' }]
const SETTINGS: Item[] = [{ text: 'Profile', icon: 'user', keys: '⌘P' }, { text: 'Billing', icon: 'credit-card', keys: '⌘B' }, { text: 'Settings', icon: 'settings', keys: '⌘S' }]
const DEMO: Group[] = [{ heading: 'Suggestions', items: SUGGESTIONS }, { heading: 'Settings', items: SETTINGS }]
const MANY: Group[] = [
  { heading: 'Navigation', items: [{ text: 'Home', icon: 'home', keys: '⌘H' }, { text: 'Inbox', icon: 'inbox', keys: '⌘I' }, { text: 'Documents', icon: 'file-text', keys: '⌘D' }, { text: 'Folders', icon: 'folder', keys: '⌘F' }] },
  { heading: 'Actions', items: [{ text: 'New File', icon: 'plus', keys: '⌘N' }, { text: 'New Folder', icon: 'folder-plus', keys: '⇧⌘N' }, { text: 'Copy', icon: 'copy', keys: '⌘C' }, { text: 'Cut', icon: 'scissors', keys: '⌘X' }, { text: 'Paste', icon: 'clipboard-paste', keys: '⌘V' }, { text: 'Delete', icon: 'trash', keys: '⌫' }] },
  { heading: 'View', items: [{ text: 'Grid View', icon: 'layout-grid' }, { text: 'List View', icon: 'list' }, { text: 'Zoom In', icon: 'zoom-in', keys: '⌘+' }, { text: 'Zoom Out', icon: 'zoom-out', keys: '⌘-' }] },
  { heading: 'Account', items: [{ text: 'Profile', icon: 'user', keys: '⌘P' }, { text: 'Billing', icon: 'credit-card', keys: '⌘B' }, { text: 'Settings', icon: 'settings', keys: '⌘S' }, { text: 'Notifications', icon: 'bell' }, { text: 'Help & Support', icon: 'help-circle' }] },
  { heading: 'Tools', items: [{ text: 'Calculator', icon: 'calculator' }, { text: 'Calendar', icon: 'calendar-4' }, { text: 'Image Editor', icon: 'image' }, { text: 'Code Editor', icon: 'code' }] },
]

export function commandKit(style: StyleName): BlockDef {
  const v = commandValues[style]
  const { styleOf } = buttonKit(style)
  const dialog = dialogParts(style)

  const text = (id: string, name: string, words: string, base: Decl, level = 'p', when?: Decl, is = 'on'): Node =>
    ({ id, kind: 'text', name, slot: {}, props: { level, runs: [{ text: words }] }, style: { base: { margin: 0, ...base }, ...(when ? { when: [{ state: 'cmd', is, decl: when }] } : {}) } }) as never

  const icon = (id: string, name: LucideName, size: number, color: Color | 'currentColor', extra: Decl = {}): Node =>
    ({ id, kind: 'shape', name: 'Icon', slot: {}, props: { geometry: { type: 'path', d: toPath(LUCIDE_SVG[name]), view: [24, 24] }, fill: 'none', stroke: { color, width: 2 } }, style: { base: { width: px(size), height: px(size), minWidth: px(size), ...extra } } }) as never

  /** `.field` holds the placeholder and, once the module runs, the input laid over it */
  const search = (inDialog: boolean): Node => {
    // the input's own height: the row's less its border
    const h = (inDialog ? v.dialog.inputH : v.input === 'row' ? 36 : 32) - (v.input === 'row' ? 1 : 2)
    const field: Node = { id: 'field', kind: 'box', name: 'Search field', slot: {}, style: { base: { position: 'relative', width: 'fill', height: px(h), color: c(v.selected.fg === 'foreground' ? 'foreground' : 'popover-foreground') } } as never, children: [text('ph', 'Placeholder', 'Type a command or search...', { size: 14, lineHeight: h / 14, color: v.input === 'row' ? c('muted-foreground') : alpha('foreground', 0.5), nowrap: true })] }
    const glass = icon('glass', 'search', inDialog ? v.dialog.icon : 16, c(v.input === 'row' ? 'foreground' : 'muted-foreground'), { opacity: 0.5 })
    const base: Decl =
      v.input === 'row'
        ? { align: 'center', gap: 8, padding: [0, 12, 0, 12], borderBottom: { width: 1, color: c('border') } }
        : { align: 'center', gap: 6, padding: [0, 8, 0, 8], radius: v.inputRadius, bg: c(v.inputBg), border: { width: 1, color: v.inputBorder ? c(v.inputBg) : '#00000000' } }
    // nova's and rhea's input is an InputGroup: its ring and ring border show while the input has focus
    const group = v.input === 'group' ? inputGroupValues[style].focus : undefined
    const focus = group ? { focusWithin: { borderColor: c('ring'), shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: group.ring }] } } : {}
    const eased = group ? { ...base, transition: { what: group.transition.what, ms: group.transition.ms, ease: 'smooth' } } : base
    const row: Node = { id: 'search', kind: 'row', name: 'Search', slot: {}, style: { base: eased, phone: { direction: 'row' }, ...focus } as never, children: [glass, field] }
    // the box round it is there in every style, so a setting's node is the same node
    return { id: 'wrap', kind: 'box', name: 'Search', slot: {}, style: { base: { padding: v.input === 'row' ? 0 : [4, 4, 0, 4] } }, children: [row] }
  }

  // `first` is drawn active, as cmdk marks it on mount; the module marks it 'no' when another is
  const item = (id: string, it: Item, inDialog: boolean, first: boolean): Node => {
    const d = v.dialog
    const py = inDialog ? d.itemPy : v.item.py
    const on = { bg: c(v.selected.bg), color: c(v.selected.fg) }
    return {
      id,
      kind: 'row',
      name: 'Item',
      slot: {},
      ...(it.disabled ? { props: { disabled: true } } : {}),
      style: {
        base: { align: 'center', gap: 8, padding: [py, 8, py, 8], radius: inDialog ? v.item.dialogRadius : v.item.radius, cursor: 'default', ...(v.item.minH && py === 6 ? { minHeight: px(v.item.minH) } : {}), ...(it.disabled ? { opacity: 0.5 } : {}), ...(first ? on : {}) },
        phone: { direction: 'row' },
        when: [{ state: 'cmd', is: 'on', decl: on }, ...(first ? [{ state: 'cmd', is: 'no', decl: { bg: '#00000000', color: c('popover-foreground') } }] : [])],
      } as never,
      children: [
        ...(it.icon ? [icon(`${id}c`, it.icon, inDialog ? d.icon : 16, v.iconMuted ? c('muted-foreground') : 'currentColor')] : []),
        text(`${id}t`, 'Label', it.text, { size: 14, lineHeight: 20 / 14, width: 'fill' }),
        ...(it.keys ? [text(`${id}k`, 'Shortcut', it.keys, { size: 12, lineHeight: 16 / 12, letterSpacing: 0.1, nowrap: true, minWidth: 'fit', color: c(first && v.selected.shortcut ? 'foreground' : 'muted-foreground') }, 'span', v.selected.shortcut ? { color: c(first ? 'muted-foreground' : 'foreground') } : undefined, first ? 'no' : 'on')] : []),
      ],
    }
  }

  /** the input row and the list: what a command is, inline or in a dialog */
  const command = (groups: Group[], inDialog: boolean): Node[] => {
    const list: Node[] = [text('empty', 'Empty', 'No results found.', { hidden: true, size: 14, lineHeight: 20 / 14, textAlign: 'center', padding: [24, 0, 24, 0] })]
    groups.forEach((g, n) => {
      if (n) list.push({ id: `sep${n}`, kind: 'box', name: 'Separator', slot: {}, style: { base: { height: px(1), bg: v.sep.my ? alpha('border', 0.5) : c('border'), ...(v.sep.my ? { margin: [v.sep.my, 0, v.sep.my, 0] } : {}) } } as never, children: [] })
      list.push({
        id: `g${n + 1}`,
        kind: 'column',
        name: g.heading,
        slot: {},
        style: { base: { padding: inDialog && v.dialog.close ? [n ? 0 : 4, 8, 4, 8] : [4, 4, 4, 4] } },
        children: [text(`g${n + 1}h`, 'Heading', g.heading, { size: 12, lineHeight: 16 / 12, weight: 500, padding: [6, 8, 6, 8], color: c('muted-foreground') }), ...g.items.map((it, i) => item(`g${n + 1}i${i + 1}`, it, inDialog, !n && !i))],
      })
    })
    return [search(inDialog), { id: 'list', kind: 'column', name: 'List', slot: {}, style: { base: { maxHeight: px(v.list), overflow: 'scroll-y', color: c('popover-foreground') } }, children: list }]
  }

  const state = [{ name: 'cmd', values: ['off', 'on', 'no'], initial: 'off' }]
  const island = (children: Node[], base: Decl, settings?: Record<string, unknown>, extra: Decl = {}): Node =>
    ({ id: 'root', kind: 'island', name: 'Command', slot: {}, props: { island: 'shadcn-command', ...(settings ? { settings } : {}) }, state, style: { base, ...extra }, children }) as never

  // rhea's card also has shadow-sm
  const ringShadow = (color: Color) => [{ x: 0, y: 0, blur: 0, spread: 1, color }, ...(v.edge === 'ring-rhea' ? [{ style: 'shadcn-shadow-sm' }] : [])]

  const inline = (groups: Group[]): Node => {
    const ring = v.edge === 'border' ? undefined : ringOf(v.edge === 'ring' ? 'card-ring' : 'card-ring-rhea')
    const edge: Decl = ring ? { shadow: ringShadow(ring.light) } : { border: { width: 1, color: c('border') }, shadow: shadowOf('md') }
    return island(command(groups, false), { width: 'fill', maxWidth: px(v.width), overflow: 'clip', radius: v.radius, padding: v.pad, bg: c('popover'), ...edge }, undefined, ring?.dark ? { dark: { shadow: ringShadow(ring.dark) } } : {})
  }

  // a button in a form posts it unless it says it is a button
  const closeX = (): Node => {
    const x = dialog.closeX()
    return { ...x, props: { ...x.props, type: 'button' } } as Node
  }

  const inDialog = (trigger: Node, groups: Group[], hotkey?: string): Node => {
    const d = v.dialog
    const panel = dialog.layer('Command palette', [
      // shadcn's sr-only DialogTitle
      text('title', 'Title', 'Command Palette', { position: 'absolute', width: px(1), height: px(1), overflow: 'clip', opacity: 0, size: 14 }, 'h2'),
      ...command(groups, true),
      // Nova's and Rhea's CommandDialog shows no close button (Escape and a click outside close it)
      ...(d.close ? [closeX()] : []),
    ], 'any', d.width)
    panel.style!.base = { ...panel.style!.base, padding: v.pad, gap: 0, radius: d.radius, bg: c('popover'), color: c('popover-foreground'), overflow: 'clip' } as never
    panel.slot = {}
    return island([trigger, panel], { width: 'fit' }, hotkey ? { hotkey } : undefined)
  }

  const open: Node = { id: 'trigger', kind: 'button', name: 'Trigger', slot: {}, props: { label: 'Open Menu', command: 'show-modal', opens: 'panel', type: 'button' }, style: styleOf('outline') }
  // the New York dialog demo's "Press ⌘J", as a button too: with no keyboard, or no script, there must be a way in
  const hint: Node = { id: 'trigger', kind: 'button', name: 'Trigger', slot: {}, props: { label: 'Press ⌘J', command: 'show-modal', opens: 'panel', type: 'button' }, style: styleOf('ghost') }

  const words = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })
  const look = (id: string, name: string, tree: Node) => ({ id, name, tree })

  return {
    id: 'shadcn.command',
    version: 1,
    name: 'Command',
    category: 'navigation',
    guide:
      'A list of commands to search: type to filter, arrows, Home, End and Enter. Looks: default (inline), basic, shortcuts, groups, scrollable (a button opens a dialog), dialog (also ⌘J or Ctrl+J). An item row takes a link; to set a state, make its label a button with on. Site only; uses the kit’s script, without it the list is whole. Settings: placeholder, empty.',
    looks: [
      look('default', 'Default', inline(style === 'new-york' ? [{ heading: 'Suggestions', items: [SUGGESTIONS[0], SUGGESTIONS[1], { ...SUGGESTIONS[2], disabled: true }] }, DEMO[1]] : DEMO)),
      look('basic', 'Basic', inDialog(open, [{ heading: 'Suggestions', items: SUGGESTIONS.map(({ text: t }) => ({ text: t })) }])),
      look('shortcuts', 'Shortcuts', inDialog(open, [DEMO[1]])),
      look('groups', 'Groups', inDialog(open, DEMO)),
      look('scrollable', 'Scrollable', inDialog(open, MANY)),
      look('dialog', 'Dialog', inDialog(hint, DEMO, 'j')),
    ],
    settings: [words('placeholder', 'Placeholder', 'ph.props.runs'), words('empty', 'No results', 'empty.props.runs')],
  }
}

export const command: BlockDef = commandKit('new-york')
