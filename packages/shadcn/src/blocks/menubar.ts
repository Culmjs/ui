import type { BlockDef, Color, Node, Setting } from '@culmjs/core'
import { c, TRANSPARENT } from '../palette.ts'
import { px } from './dialog.ts'
import { menuItemParts } from './menu-item.ts'
import type { StyleName } from '../styles/index.ts'
import { menubarValues } from '../styles/menubar.ts'

// shadcn.menubar: shadcn's menubar in each style (the numbers are src/styles/menubar.ts), as the docs' "Basic" example: File (New Tab, New Window, a disabled New Incognito Window, a separator, Print...) and Edit (Undo, Redo, a separator, Cut, Copy, Paste).
// Each menu is a column holding its trigger and its panel, and the panel is core's anchored popover layer (`popover-auto`, `anchor` bottom start, gap 8 = sideOffset, and a `move` of -4 px = alignOffset): it flips at the window's edge, closes on Escape and on a click outside, and opening one menu closes the other (a popover layer is light dismissed by another).
// `keys: arrows` is on each panel and not on the bar: ArrowDown on a trigger then enters its own menu (on the bar it would move along the bar). The items are buttons that close the menu (`hide-popover`).
// The root holds one on-off state per menu; the panel's `enter-view` and `leave-view` write it (a closed popover is not in view however it closes), and the trigger's open look reads it. Hovering the other trigger does not switch menus, a menu does not open on hover (gap menubar-hover-switch), a row does nothing when chosen, and the rows are buttons with no menu roles (gap menu-roles).
// Every style's content opens with fade-in, zoom-in-95 and slide-in-from-top-2 (150 ms in new-york, `duration-100` in nova and rhea) on core's `ease`, and closes the way it opened (shadcn's exit only fades and zooms: gap popup-exit-slide). Nova's and rhea's content is opaque (`bg-popover`): the translucent `cn-menu-translucent` is shadcn's opt-in `menuColor`, which the CLI's default strips.

// each row has its own id (the menu's id and the row's), so adding an item does not renumber the others
type Row = { id: string; words: string; key?: string; disabled?: boolean }
const MENUS: { id: string; label: string; rows: (Row | 'sep')[] }[] = [
  { id: 'file', label: 'File', rows: [{ id: 'newtab', words: 'New Tab', key: '⌘T' }, { id: 'newwindow', words: 'New Window', key: '⌘N' }, { id: 'incognito', words: 'New Incognito Window', disabled: true }, 'sep', { id: 'print', words: 'Print...', key: '⌘P' }] },
  { id: 'edit', label: 'Edit', rows: [{ id: 'undo', words: 'Undo', key: '⌘Z' }, { id: 'redo', words: 'Redo', key: '⇧⌘Z' }, 'sep', { id: 'cut', words: 'Cut' }, { id: 'copy', words: 'Copy' }, { id: 'paste', words: 'Paste' }] },
]

export function menubarKit(style: StyleName): BlockDef {
  const v = menubarValues[style]
  const tone = (name: string, alpha = 1): Color => (alpha === 1 ? c(name) : { style: `shadcn-${name}`, alpha })
  const ring = (light: number): Color => tone('foreground', light)
  // shadow-md (two layers) or shadow-lg (the palette's): the literal #0000001a is Tailwind's black/10
  const md = [{ x: 0, y: 4, blur: 6, spread: -1, color: '#0000001a' as const }, { x: 0, y: 2, blur: 4, spread: -2, color: '#0000001a' as const }]
  const lift = v.content.shadow === 'md' ? md : [{ style: 'shadcn-shadow-lg' }]
  const edgeShadow = (alpha: number) => (v.content.edge === 'ring' ? [{ x: 0, y: 0, blur: 0, spread: 1, color: ring(alpha) }] : [])

  const rowH = Math.max(v.item.minH, 20 + 2 * v.item.py)
  const hl = v.item.highlight
  const { hit, itemRow, shortcut } = menuItemParts(v.item, rowH, { size: 14, lineHeight: 20 / 14 }, { bg: tone(hl.style, hl.alpha), ...(hl.style === 'accent' ? { fg: c('accent-foreground') } : {}) })
  const item = (menu: string, row: Row): Node =>
    itemRow(`${menu}${row.id}`, row.words, row.disabled, [
      hit(`${menu}${row.id}t`, row.words, { command: 'hide-popover', opens: `${menu}panel` }, [0, v.item.px + (row.key ? 44 : 0), 0, v.item.px], row.disabled),
      ...(row.key ? [shortcut(`${menu}${row.id}k`, row.key)] : []),
    ])
  const separator = (menu: string): Node => ({
    id: `${menu}separator`,
    kind: 'column',
    name: 'Separator',
    slot: {},
    style: { base: { height: px(1), margin: [4, -4, 4, -4], bg: v.separator.style === 'border' ? tone('border', v.separator.alpha) : tone('foreground', v.separator.alpha) } },
  })

  const panel = (m: (typeof MENUS)[number]): Node => ({
    id: `${m.id}panel`,
    kind: 'column',
    name: `${m.label} menu`,
    slot: {},
    props: { layer: 'popover-auto', keys: 'arrows' },
    on: [{ on: 'enter-view', do: { set: m.id, to: 'on' } }, { on: 'leave-view', do: { set: m.id, to: 'off' } }],
    style: {
      base: {
        anchor: { side: 'bottom', align: 'start', gap: 8 },
        minWidth: px(v.content.minW),
        padding: 4,
        radius: v.content.radius,
        bg: tone('popover', v.content.alpha),
        color: c('popover-foreground'),
        ...(v.content.edge === 'border' ? { border: { width: 1, color: c('border') } } : {}),
        shadow: [...edgeShadow(v.content.ring.light), ...lift],
        move: { x: px(-4), y: px(v.content.opens ? -8 : 0) },
        ...(v.content.opens ? { opacity: 0, scale: 0.95, origin: 'top-left', transition: { what: 'all', ms: style === 'new-york' ? 150 : 100, ease: 'ease', opening: true } } : {}),
      },
      ...(v.content.edge === 'ring' && v.content.ring.light !== v.content.ring.dark ? { dark: { shadow: [...edgeShadow(v.content.ring.dark), ...lift] } } : {}),
      ...(v.content.opens ? { open: { opacity: 1, scale: 1, move: { x: px(-4), y: px(0) } } } : {}),
    },
    children: m.rows.map((r) => (r === 'sep' ? separator(m.id) : item(m.id, r))),
  })

  const trigger = (m: (typeof MENUS)[number]): Node => {
    const openLook = v.trigger.open === 'accent' ? { bg: c('accent'), color: c('accent-foreground') } : { bg: c('muted') }
    return {
      id: `${m.id}trigger`,
      kind: 'button',
      name: `${m.label} trigger`,
      slot: {},
      props: { label: m.label, command: 'toggle-popover', opens: `${m.id}panel` },
      style: {
        base: {
          width: 'fit',
          padding: [v.trigger.py, v.trigger.px, v.trigger.py, v.trigger.px],
          radius: v.trigger.radius,
          bg: TRANSPARENT,
          color: c('foreground'),
          size: 14,
          lineHeight: 20 / 14,
          weight: 500,
          justify: 'center',
          align: 'center',
          nowrap: true,
        },
        ...(v.trigger.hover ? { hover: { bg: c('muted') } } : {}),
        ...(v.trigger.open === 'accent' ? { focus: openLook } : {}),
        when: [{ state: m.id, is: 'on', decl: openLook }],
      },
    }
  }

  const tree = (): Node => ({
    id: 'root',
    kind: 'row',
    name: 'Menubar',
    slot: {},
    state: MENUS.map((m) => ({ name: m.id, values: 'on-off' as const, initial: 'off' })),
    style: {
      base: {
        width: 'fit',
        height: px(v.root.h),
        align: 'center',
        gap: v.root.gap,
        padding: v.root.padding,
        radius: v.root.radius,
        border: { width: 1, color: c('border') },
        ...(v.root.bg ? { bg: c('background') } : {}),
        ...(v.root.shadow ? { shadow: [{ style: 'shadcn-shadow-xs' }] } : {}),
      },
      phone: { direction: 'row' },
    },
    children: MENUS.map((m) => ({
      id: m.id,
      kind: 'column',
      name: m.label,
      slot: {},
      style: { base: { position: 'relative', width: 'fit' } },
      children: [trigger(m), panel(m)],
    })),
  })

  const label = (key: string, name: string, path: string): Setting => ({ key, label: name, type: 'text', actions: [{ do: 'set', path }] })
  return {
    id: 'shadcn.menubar',
    version: 1,
    name: 'Menubar',
    category: 'navigation',
    guide:
      "shadcn's Menubar: a bar of File and Edit, each opening an anchored panel of items with shortcuts, a disabled item and a separator. The panel flips at the window's edge, closes on Escape or a click outside, and opening one closes the other; the arrow keys, Home and End move between items; a click or Enter on one closes it. No hover opening or switching, no menu roles. Settings: fileLabel, editLabel. Site only.",
    // one look: a layer open at load cannot take core's anchor, so the docs and the gallery click the File trigger open
    looks: [{ id: 'default', name: 'Default', tree: tree() }],
    settings: [label('fileLabel', 'File trigger', 'filetrigger.props.label'), label('editLabel', 'Edit trigger', 'edittrigger.props.label')],
  }
}

export const menubar: BlockDef = menubarKit('new-york')
