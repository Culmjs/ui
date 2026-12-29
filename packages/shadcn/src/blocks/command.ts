import type { BlockDef, Color, Link, Node, Setting, SettingFn } from '@culmjs/core'
import { alpha, c, ringOf } from '../palette.ts'
import { commandValues } from '../styles/command.ts'
import { inputGroupValues } from '../styles/input-group.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { dialogParts } from './dialog.ts'
import { LUCIDE_SVG, toPath, type LucideName } from './lucide.ts'
import { shadowOf } from './popup.ts'

// shadcn.command: shadcn v4 command.tsx (cmdk) with the docs' demos. The tree is the whole list; the island `shadcn-command` (islands/command.ts) adds the input, the filter and the keyboard.
// Without script: the list, whole and readable, a link item followed and a dialog opened by its button; the search row is drawn and cannot be typed in.
// An item is a row: give it a `link` and Enter and a click follow it. To set a state, make its label a button with the trigger (core puts a click only on a button or a link). `disabled` makes it unreachable.
// shadcn's command-rtl example, its Arabic words
const ARABIC: Group[] = [
  { heading: 'اقتراحات', items: [{ text: 'التقويم', icon: 'calendar-4' }, { text: 'البحث عن الرموز التعبيرية', icon: 'smile' }, { text: 'الآلة الحاسبة', icon: 'calculator', disabled: true }] },
  { heading: 'الإعدادات', items: [{ text: 'الملف الشخصي', icon: 'user', keys: '⌘P' }, { text: 'الفوترة', icon: 'credit-card', keys: '⌘B' }, { text: 'الإعدادات', icon: 'settings', keys: '⌘S' }] },
]
const px = (n: number) => ({ n, unit: 'px' as const })
type Decl = Record<string, unknown>
type Item = { text: string; icon?: LucideName; keys?: string; disabled?: boolean; link?: Link }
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

/** The nodes of a command in a style: its builders, which the block's looks and its `items` setting share. */
function commandParts(style: StyleName) {
  const v = commandValues[style]
  const { styleOf } = buttonKit(style)
  const dialog = dialogParts(style)

  const text = (id: string, name: string, words: string, base: Decl, level = 'p', when?: Decl, is = 'on'): Node =>
    ({ id, kind: 'text', name, slot: {}, props: { level, runs: [{ text: words }] }, style: { base: { margin: 0, ...base }, ...(when ? { when: [{ state: 'cmd', is, decl: when }] } : {}) } }) as never

  const icon = (id: string, name: LucideName, size: number, color: Color | 'currentColor', extra: Decl = {}): Node =>
    ({ id, kind: 'shape', name: 'Icon', slot: {}, props: { geometry: { type: 'path', d: toPath(LUCIDE_SVG[name]), view: [24, 24] }, fill: 'none', stroke: { color, width: 2 } }, style: { base: { width: px(size), height: px(size), minWidth: px(size), ...extra } } }) as never

  /** `.field` holds the placeholder and, once the module runs, the input laid over it */
  const search = (inDialog: boolean, placeholder: string): Node => {
    // the input's own height: the row's less its border
    const h = (inDialog ? v.dialog.inputH : v.input === 'row' ? 36 : 32) - (v.input === 'row' ? 1 : 2)
    const field: Node = { id: 'field', kind: 'box', name: 'Search field', slot: {}, style: { base: { position: 'relative', width: 'fill', height: px(h), color: c(v.selected.fg === 'foreground' ? 'foreground' : 'popover-foreground') } } as never, children: [text('ph', 'Placeholder', placeholder, { size: 14, lineHeight: h / 14, color: v.input === 'row' ? c('muted-foreground') : alpha('foreground', 0.5), nowrap: true })] }
    const glass = icon('glass', 'search', inDialog ? v.dialog.icon : 16, c(v.input === 'row' ? 'foreground' : 'muted-foreground'), { opacity: 0.5 })
    const base: Decl =
      v.input === 'row'
        ? { align: 'center', gap: 8, padding: [0, 12, 0, 12], borderBottom: { width: 1, color: c('border') } }
        : { align: 'center', gap: 6, padding: [0, 8, 0, 8], radius: v.inputRadius, bg: c(v.inputBg), border: { width: 1, color: v.inputBorder ? c(v.inputBg) : '#00000000' }, transition: { ...inputGroupValues[style].focus.transition, ease: 'smooth' } }
    // no ring on focus: shadcn's rule asks for `data-slot=input-group-control`, and cmdk's input is `command-input`
    const row: Node = { id: 'search', kind: 'row', name: 'Search', slot: {}, style: { base, phone: { direction: 'row' } } as never, children: [glass, field] }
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
  const command = (groups: Group[], inDialog: boolean, [placeholder, none] = ['Type a command or search...', 'No results found.']): Node[] => {
    const list: Node[] = [text('empty', 'Empty', none, { hidden: true, size: 14, lineHeight: 20 / 14, textAlign: 'center', padding: [24, 0, 24, 0] })]
    // cmdk marks the first row that is not disabled
    const firstOn = groups.flatMap((g) => g.items).find((i) => !i.disabled)
    groups.forEach((g, n) => {
      if (n) list.push({ id: `sep${n}`, kind: 'box', name: 'Separator', slot: {}, style: { base: { height: px(1), minHeight: px(1), bg: v.sep.my ? alpha('border', 0.5) : c('border'), ...(v.sep.my ? { margin: [v.sep.my, 0, v.sep.my, 0] } : {}) } } as never, children: [] })
      list.push({
        id: `g${n + 1}`,
        kind: 'column',
        name: g.heading,
        slot: {},
        style: { base: { padding: inDialog && v.dialog.close ? [n ? 0 : 4, 8, 4, 8] : [4, 4, 4, 4] } },
        children: [text(`g${n + 1}h`, 'Heading', g.heading, { size: 12, lineHeight: 16 / 12, weight: 500, padding: [6, 8, 6, 8], color: c('muted-foreground') }), ...g.items.map((it, i) => item(`g${n + 1}i${i + 1}`, it, inDialog, it === firstOn))],
      })
    })
    return [search(inDialog, placeholder), { id: 'list', kind: 'column', name: 'List', slot: {}, style: { base: { maxHeight: px(v.list), overflow: 'scroll-y', ...(style === 'new-york' ? {} : { scrollbar: 'none' }), color: c('popover-foreground') } }, children: list }]
  }

  return { v, styleOf, dialog, text, icon, search, item, command }
}

// A right-to-left block on a left-to-right page: its rows run backwards and its words say their direction. On a right-to-left site core mirrors every row itself, so the look that is drawn for this would turn twice (gap command-rtl-twice).
const mirrored = (n: Node): Node => {
  const children = n.children?.map(mirrored)
  if (n.kind === 'text') return { ...n, props: { ...n.props, ...(n.name === 'Shortcut' ? {} : { dir: 'rtl' }) } } as Node
  if (n.kind !== 'row') return children ? { ...n, children } : n
  return { ...n, children: children?.map((c, i) => ({ ...c, style: { ...c.style, base: { ...c.style?.base, order: 0 - i } } }) as Node) }
}

const walk = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(walk)]
const local = (root: Node, id: string) => walk(root).find((n) => n.id === `${root.id}.${id}`)
const wordsOf = (n: Node | undefined) => ((n?.props as { runs?: { text: string }[] })?.runs ?? []).map((r) => r.text).join('')
const labelOf = (item: Node) => {
  const l = item.children!.find((c) => c.id === `${item.id}t`)!
  return l.kind === 'button' ? String((l.props as { label: string }).label) : wordsOf(l)
}
const AUTO_URL = /^(https?:|\/.|#)/
/** A link as a line says it, and back: a page, a file, an email or a URL. */
const linkWords = (n: Node) => {
  const l = (n.props as { link?: { page?: string; file?: string; email?: string; url?: string } } | undefined)?.link
  if (!l) return ''
  if (l.page) return `page:${l.page}`
  if (l.file) return `file:${l.file}`
  if (l.email) return `mailto:${l.email}`
  return AUTO_URL.test(l.url!) ? l.url! : `url:${l.url}`
}
const linkFrom = (words: string): Link | undefined => {
  const [, kind, rest] = /^(page|file|mailto|url):(.+)$/.exec(words) ?? []
  if (kind) return (kind === 'mailto' ? { email: rest } : { [kind]: rest }) as Link
  return AUTO_URL.test(words) ? { url: words } : undefined
}
/** `fresh`, with each key of `old` that the site changed from `ref` (the node the kit would have drawn in `old`'s place). */
const keep = (old: Record<string, unknown>, ref: Record<string, unknown>, fresh: Record<string, unknown>): Record<string, unknown> => {
  const out = { ...fresh }
  for (const [k, v] of Object.entries(old)) if (JSON.stringify(v) !== JSON.stringify(ref[k])) out[k] = k === 'base' ? keep(v as never, (ref[k] ?? {}) as never, (fresh[k] ?? {}) as never) : v
  return out
}

/** `items`: the list as lines, `# Heading` and then `Label | shortcut | link | disabled`. */
function itemsFn(style: StyleName): SettingFn {
  const groupsOf = (list: Node) => list.children!.filter((c) => c.kind === 'column')
  return {
    read: (root) =>
      groupsOf(local(root, 'list')!)
        .flatMap((g) => {
          const [head, ...items] = g.children!
          return [`# ${wordsOf(head)}`, ...items.map((i) => [labelOf(i), wordsOf(i.children!.find((c) => c.id === `${i.id}k`)), linkWords(i), (i.props as { disabled?: boolean } | undefined)?.disabled ? 'disabled' : ''].filter(Boolean).join(' | '))]
        })
        .join('\n'),
    apply: (root, value) => {
      const lines = (Array.isArray(value) ? (value as ({ text: string } | { br: true })[]).map((r) => ('br' in r ? '\n' : r.text)).join('') : String(value)).split('\n').map((l) => l.trim()).filter(Boolean)
      const groups: Group[] = []
      for (const line of lines) {
        if (line.startsWith('#')) groups.push({ heading: line.replace(/^#+\s*/, ''), items: [] })
        else {
          if (!groups.length) throw new Error('Start with a heading line, such as "# Suggestions".')
          const [words, ...more] = line.split('|').map((s) => s.trim())
          const it: Item = { text: words }
          for (const m of more) {
            if (m === 'disabled') it.disabled = true
            else if (linkFrom(m)) it.link = linkFrom(m)
            else if (m && it.keys) throw new Error(`"${line}" has two shortcuts.`)
            else if (m) it.keys = m
          }
          groups[groups.length - 1].items.push(it)
        }
      }
      if (groups.some((g) => !g.heading || !g.items.length)) throw new Error('Every group needs a heading and at least one item.')
      const list = local(root, 'list')!
      const panel = local(root, 'panel')
      // what a line cannot say stays with the item of the same words: its icon, and a label made into a button
      const old = new Map(groupsOf(list).flatMap((g) => g.children!.slice(1)).map((i) => [labelOf(i), i]))
      const rtl = (local(root, 'ph')!.props as { dir?: string }).dir === 'rtl'
      const { command } = commandParts(style)
      const built = command(groups, !!panel)[1]
      // the kit's own row as it drew a first one and any other: what differs from it in `old` is the site's
      const [first, other] = command([{ heading: 'a', items: [{ text: 'a', keys: 'a' }, { text: 'b', keys: 'b' }] }], !!panel)[1].children![1].children!.slice(1)
      const named = (n: Node): Node => ({ ...n, id: `${root.id}.${n.id}`, ...(n.children ? { children: n.children.map(named) } : {}) })
      let fresh = named(built).children!.slice(1)
      for (const g of fresh.filter((n) => n.kind === 'column'))
        g.children!.slice(1).forEach((item, n) => {
          const it = groups[Number(g.id.split('.g').pop()) - 1].items[n]
          if (it.link) item.props = { ...item.props, link: it.link } as never
          const before = old.get(it.text)
          if (!before) return
          const ref = before.style?.when?.some((w) => w.is === 'no') ? first : other
          item.style = keep(before.style as never, ref.style as never, item.style as never) as never
          const icon = before.children!.find((c) => c.id === `${before.id}c`)
          if (icon) item.children!.unshift({ ...structuredClone(icon), id: `${item.id}c` })
          const label = before.children!.find((c) => c.id === `${before.id}t`)!
          const at = icon ? 1 : 0
          if (label.kind === 'button') item.children![at] = { ...structuredClone(label), id: `${item.id}t` }
          else item.children![at].style = keep(label.style as never, ref.children![0].style as never, item.children![at].style as never) as never
        })
      // mirrored last: the icon and label taken over are in the order too
      if (rtl) fresh = fresh.map(mirrored)
      const empty = list.children![0]
      // with no item left the empty words show from the start
      const { hidden: _, ...shown } = empty.style!.base as Record<string, unknown>
      empty.style = { ...empty.style, base: { ...shown, ...(groups.length ? { hidden: true } : {}) } } as never
      list.children = [empty, ...fresh]
      return root
    },
  }
}

/** Words of a node that only the dialog looks have. */
const dialogOnly = (root: Node): Node => {
  const panel = local(root, 'panel')
  if (!panel) throw new Error('This look has no dialog.')
  return panel
}
const titleFn: SettingFn = {
  read: (root) => wordsOf(local(root, 'title')),
  apply: (root, value) => {
    if (String(value) === titleFn.read(root)) return root
    dialogOnly(root)
    local(root, 'title')!.props = { level: 'h2', runs: [{ text: String(value) }] } as never
    return root
  },
}
const hotkeyFn: SettingFn = {
  read: (root) => String((root.props as { settings?: { hotkey?: string } }).settings?.hotkey ?? ''),
  apply: (root, value) => {
    const key = String(value).trim().toLowerCase()
    // what was read, written back (a look without a dialog reads '')
    if (key === hotkeyFn.read(root)) return root
    dialogOnly(root)
    if (key && !/^[\p{L}\p{N}]$/u.test(key)) throw new Error(`The key is one letter or digit, such as "k" for ⌘K: "${key}" is not.`)
    const { hotkey: _, ...rest } = (root.props as { settings?: Record<string, unknown> }).settings ?? {}
    root.props = { ...root.props, settings: { ...rest, ...(key ? { hotkey: key } : {}) } } as never
    // the button that names the key (it has the key's cap) names the new one
    const trigger = local(root, 'trigger')!
    const cap = local(root, 'cap')
    if (cap) {
      trigger.props = { ...trigger.props, label: key ? `Press ⌘${key.toUpperCase()}` : 'Open Menu' } as never
      const { hidden: _h, ...base } = cap.style!.base as Record<string, unknown>
      cap.style = { ...cap.style, base: { ...base, ...(key ? {} : { hidden: true }) } } as never
    }
    return root
  },
}
export const commandSettingFns = (style: StyleName): Record<string, SettingFn> => ({ 'shadcn.command.items': itemsFn(style), 'shadcn.command.title': titleFn, 'shadcn.command.hotkey': hotkeyFn })

export function commandKit(style: StyleName): BlockDef {
  const { v, styleOf, dialog, text, command } = commandParts(style)

  const state = [{ name: 'cmd', values: ['off', 'on', 'no'], initial: 'off' }]
  const island = (children: Node[], base: Decl, settings?: Record<string, unknown>, extra: Decl = {}): Node =>
    ({ id: 'root', kind: 'island', name: 'Command', slot: {}, props: { island: 'shadcn-command', ...(settings ? { settings } : {}) }, state, style: { base, ...extra }, children }) as never

  // rhea's card also has shadow-sm
  const ringShadow = (color: Color) => [{ x: 0, y: 0, blur: 0, spread: 1, color }, ...(v.edge === 'ring-rhea' ? [{ style: 'shadcn-shadow-sm' }] : [])]

  const inline = (groups: Group[], said?: [string, string]): Node => {
    const ring = v.edge === 'border' ? undefined : ringOf(v.edge === 'ring' ? 'card-ring' : 'card-ring-rhea')
    const edge: Decl = ring ? { shadow: ringShadow(ring.light) } : { border: { width: 1, color: c('border') }, shadow: shadowOf('md') }
    return island(command(groups, false, said), { width: 'fill', maxWidth: px(v.width), overflow: 'clip', radius: v.radius, padding: v.pad, bg: c('popover'), ...edge }, undefined, ring?.dark ? { dark: { shadow: ringShadow(ring.dark) } } : {})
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
    const settings = { ...(hotkey ? { hotkey } : {}), ...(style === 'new-york' ? {} : { top: true }) }
    return island([trigger, panel], { width: 'fit' }, Object.keys(settings).length ? settings : undefined)
  }

  const open: Node = { id: 'trigger', kind: 'button', name: 'Trigger', slot: {}, props: { label: 'Open Menu', command: 'show-modal', opens: 'panel', type: 'button' }, style: styleOf('outline') }
  // shadcn's line "Press ⌘J" with its key cap, as a button: with no keyboard, or no script, there must be a way in. A button holds one string, so the
  // cap is a shape behind the key.
  const plain = styleOf('ghost').base as Record<string, unknown>
  const hint: Node = {
    id: 'trigger',
    kind: 'button',
    name: 'Trigger',
    slot: {},
    props: { label: 'Press ⌘J', command: 'show-modal', opens: 'panel', type: 'button' },
    style: { base: { ...plain, padding: [0, 6, 0, 0], size: 14, weight: 400, color: c('muted-foreground'), bg: '#00000000' }, focus: styleOf('ghost').focus },
    children: [{ id: 'cap', kind: 'shape', name: 'Key cap', slot: {}, props: { geometry: { type: 'path', d: 'M4 0H26A4 4 0 0 1 30 4V16A4 4 0 0 1 26 20H4A4 4 0 0 1 0 16V4A4 4 0 0 1 4 0Z', view: [30, 20] }, fill: alpha('foreground', 0.08) }, placement: { mode: 'behind', x: 0, y: 8, from: 'end' }, style: { base: { width: px(30), height: px(20) } } } as never],
  } as never

  const words = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })
  const look = (id: string, name: string, tree: Node) => ({ id, name, tree })

  return {
    id: 'shadcn.command',
    version: 1,
    name: 'Command',
    category: 'navigation',
    guide:
      'A searchable list: type, arrows, Enter. Looks: default (inline); basic, shortcuts, groups, scrollable, dialog (a button opens a dialog; dialog also ⌘J or Ctrl+J); rtl (left-to-right pages only). An item row takes a link, or a button label with on. Accents ignored; a word starting with the query is marked first, not cmdk’s best. Kit script; without it the list is whole. Settings: placeholder, empty, items, title, hotkey.',
    looks: [
      look('default', 'Default', inline([{ heading: 'Suggestions', items: [SUGGESTIONS[0], SUGGESTIONS[1], { ...SUGGESTIONS[2], disabled: true }] }, DEMO[1]])),
      look('basic', 'Basic', inDialog(open, [{ heading: 'Suggestions', items: SUGGESTIONS.map(({ text: t }) => ({ text: t })) }])),
      look('shortcuts', 'Shortcuts', inDialog(open, [DEMO[1]])),
      look('groups', 'Groups', inDialog(open, DEMO)),
      look('scrollable', 'Scrollable', inDialog(open, MANY)),
      look('dialog', 'Dialog', inDialog(hint, DEMO, 'j')),
      look('rtl', 'Right to left', mirrored(inline(ARABIC, ['اكتب أمرًا أو ابحث...', 'لم يتم العثور على نتائج.']))),
    ],
    settings: [
      words('placeholder', 'Placeholder', 'ph.props.runs'),
      words('empty', 'No results', 'empty.props.runs'),
      { key: 'items', label: 'Items: "# Heading" lines, then "Label | shortcut | link | disabled"', type: 'textarea', fn: 'shadcn.command.items' },
      { key: 'title', label: 'Dialog’s title (a screen reader’s)', type: 'text', fn: 'shadcn.command.title' },
      { key: 'hotkey', label: 'Key that opens the dialog, with ⌘ or Ctrl (empty: none)', type: 'text', fn: 'shadcn.command.hotkey' },
    ],
  }
}

export const command: BlockDef = commandKit('new-york')
