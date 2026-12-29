import type { BlockDef, Node, Setting, StateDecl } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { menuParts, type MenuRow } from './dropdown-menu.ts'
import { anchoredPlace, type Side } from './popup.ts'
import { scripted } from './scripted.ts'

// shadcn.context-menu: shadcn v4 context-menu.tsx at c666d3cf, the menus of the docs' previews (measured on ui.shadcn.com/docs/components/base/context-menu, 2026-12-28).
// The menu is shadcn.dropdown-menu's (`menuParts`: its panel, rows, numbers and keys). Core has no right-click trigger, so the island `shadcn-context-menu` (src/islands/context-menu.ts) opens the panel at the pointer, on right-click, Shift+F10, the menu key and a long press.
// Without script the browser's own menu opens on right-click, so the area also holds an "Actions" button that opens the same menu, seen when the keyboard reaches it: the script changes nothing that shows.
const item = (text: string, o: Partial<Extract<MenuRow, { t: 'item' }>> = {}): MenuRow => ({ t: 'item', text, ...o })
const check = (text: string, on?: boolean): MenuRow => ({ t: 'check', text, on })
const radio = (group: string, text: string, on?: boolean): MenuRow => ({ t: 'radio', group, text, on })
const label = (text: string): MenuRow => ({ t: 'label', text })
const sep: MenuRow = { t: 'sep' }
const back = (keys: boolean): MenuRow[] => [item('Back', keys ? { shortcut: '⌘[' } : {}), item('Forward', { disabled: true, ...(keys ? { shortcut: '⌘]' } : {}) }), item('Reload', keys ? { shortcut: '⌘R' } : {})]
const tools = (width: number): MenuRow => ({ t: 'sub', text: 'More Tools', width, items: [item('Save Page...'), item('Create Shortcut...'), item('Name Window...'), sep, item('Developer Tools'), sep, item('Delete', { destructive: true })] })

/** The menu of each preview and its width (min-w-36 is 144; the demo is w-48, New York's w-52). */
const MENUS: Record<string, { name: string; width?: number; rows: MenuRow[] }> = {
  default: {
    name: 'Default',
    width: 192,
    rows: [...back(true), tools(176), sep, check('Show Bookmarks', true), check('Show Full URLs'), sep, label('People'), radio('who', 'Pedro Duarte', true), radio('who', 'Colm Tuite')],
  },
  basic: { name: 'Basic', rows: back(false) },
  sides: { name: 'Sides', rows: [item('Back'), item('Forward'), item('Reload')] },
  submenu: { name: 'Submenu', rows: [item('Copy', { shortcut: '⌘C' }), item('Cut', { shortcut: '⌘X' }), tools(144)] },
  shortcuts: { name: 'Shortcuts', rows: [...back(true), sep, item('Save', { shortcut: '⌘S' }), item('Save As...', { shortcut: '⇧⌘S' })] },
  groups: {
    name: 'Groups',
    rows: [label('File'), item('New File', { shortcut: '⌘N' }), item('Open File', { shortcut: '⌘O' }), item('Save', { shortcut: '⌘S' }), sep, label('Edit'), item('Undo', { shortcut: '⌘Z' }), item('Redo', { shortcut: '⇧⌘Z' }), sep, item('Cut', { shortcut: '⌘X' }), item('Copy', { shortcut: '⌘C' }), item('Paste', { shortcut: '⌘V' }), sep, item('Delete', { shortcut: '⌫', destructive: true })],
  },
  icons: { name: 'Icons', rows: [item('Copy', { icon: 'copy' }), item('Cut', { icon: 'scissors' }), item('Paste', { icon: 'clipboard-paste' }), sep, item('Delete', { icon: 'trash', destructive: true })] },
  checkboxes: { name: 'Checkboxes', width: 200, rows: [check('Show Bookmarks Bar', true), check('Show Full URLs'), check('Show Developer Tools', true)] },
  radio: { name: 'Radio', rows: [label('People'), radio('who', 'Pedro Duarte', true), radio('who', 'Colm Tuite'), sep, label('Theme'), radio('tone', 'Light', true), radio('tone', 'Dark'), radio('tone', 'System')] },
  destructive: { name: 'Destructive', rows: [item('Edit', { icon: 'pencil' }), item('Share', { icon: 'share' }), sep, item('Delete', { icon: 'trash', destructive: true })] },
}

const px = (n: number) => ({ n, unit: 'px' as const })
/** A button in a form submits it unless it says it does not. */
const typed = (node: Node): Node => {
  if (node.kind === 'button') node.props = { ...node.props, type: 'button' }
  node.children?.forEach(typed)
  return node
}
/** The side the menu opens on from the pointer; `data-s-side` on the area is what the island reads (right mirrors in right-to-left). */
const SIDE_CHOICES: Side[] = ['right', 'left', 'top', 'bottom']

export function contextMenuKit(style: StyleName): BlockDef {
  const menu = menuParts(style)
  const tree = (look: string): Node => {
    const { rows, width: w } = MENUS[look]
    const width = style === 'new-york' && look === 'default' ? 208 : w
    const states: StateDecl[] = rows.flatMap((r): StateDecl[] => (r.t === 'check' ? [{ name: menu.id('c', r.text), values: ['off', 'on'], initial: r.on ? 'on' : 'off' }] : []))
    for (const group of new Set(rows.flatMap((r) => (r.t === 'radio' ? [r.group!] : [])))) {
      const of = rows.filter((r): r is Extract<MenuRow, { t: 'radio' }> => r.t === 'radio' && r.group === group)
      states.push({ name: group, values: of.map((r) => menu.id('', r.text)), initial: menu.id('', (of.find((r) => r.on) ?? of[0]).text) })
    }
    // the closed look and the opening of an anchored panel
    const at = anchoredPlace('bottom', 'start', 4)
    // no `anchor`: the island places the panel, and the anchor's rules put the default look over a page's css; opened without script it stands in the middle of the window
    // and `overflow`: the browser's popover scrolls (`auto`), which an anchored panel does not, and which greys the check marks' edges
    const { anchor: _, ...rest } = at.base as Record<string, unknown>
    const base = { ...rest, overflow: 'visible' } as typeof at.base
    return {
      id: 'root',
      kind: 'column',
      name: 'Context menu',
      slot: {},
      style: { base: { width: px(style === 'new-york' ? 300 : 320), maxWidth: { n: 100, unit: '%' } } },
      // the module holds only the menu: the area is the owner's, and no island stands inside another
      children: [
        scripted('context-menu', [typed(menu.panel(rows, base, at.open, true, states, { width: width ?? 144 }))], { position: 'absolute' }),
        {
          id: 'area',
          kind: 'column',
          name: 'Area',
          slot: {},
          state: [{ name: 'side', values: [...SIDE_CHOICES], initial: 'right' }],
          style: { base: { position: 'relative', width: 'fill', aspect: style === 'new-york' ? 2 : 1.7778, justify: 'center', align: 'center', border: { width: 1, color: c('border'), style: 'dashed' }, radius: style === 'new-york' ? 8 : 14 } as never },
          children: [
            { id: 'hint', kind: 'text', name: 'Trigger text', slot: {}, props: { level: 'p', runs: [{ text: 'Right click here' }] }, style: { base: { margin: 0, size: 14, lineHeight: 20 / 14, textAlign: 'center' } } },
            { id: 'more', kind: 'button', name: 'Actions', slot: {}, props: { label: 'Actions', type: 'button', command: 'toggle-popover', opens: 'panel' }, style: { base: { position: 'absolute', inset: { bottom: px(0), right: px(0) }, opacity: 0 }, focus: { opacity: 1 } } as never },
          ],
        },
      ],
    }
  }
  const settings: Setting[] = [
    { key: 'label', label: 'Trigger text', type: 'text', actions: [{ do: 'set', path: 'hint.props.runs.0.text' }] },
    { key: 'side', label: 'Side', type: 'select', options: SIDE_CHOICES.map((value) => ({ label: value, value })), actions: [{ do: 'set', path: 'area.state.0.initial' }] },
  ]
  return {
    id: 'shadcn.context-menu',
    version: 1,
    name: 'Context menu',
    category: 'containers',
    guide:
      "An area that opens a menu at the pointer on right-click (also Shift+F10, the menu key and a long press on touch), with shadcn.dropdown-menu's items: shortcuts, a submenu, check and radio items, icons, a destructive item. Looks: default, basic, sides, submenu, shortcuts, groups, icons, checkboxes, radio, destructive. Settings: label (the area's words), side (where the menu opens from the pointer). Without script a keyboard reaches an Actions button that opens the same menu. Site only.",
    looks: Object.entries(MENUS).map(([id, m]) => ({ id, name: m.name, tree: tree(id) })),
    settings,
  }
}

export const contextMenuBlock: BlockDef = contextMenuKit('new-york')
