import type { BlockDef, Color, Node, Setting } from '@culmjs/core'
import { c, TRANSPARENT } from '../palette.ts'
import { px, text } from './dialog.ts'
import type { StyleName } from '../styles/index.ts'
import { menubarValues } from '../styles/menubar.ts'

// shadcn.menubar: shadcn's menubar in each style (the numbers are src/styles/menubar.ts), as the docs' "Basic" example: File (New Tab, New Window, a disabled New Incognito Window, a separator, Print...) and Edit (Undo, Redo, a separator, Cut, Copy, Paste).
// The popups are state panels: core 1.34's anchor and 1.35's arrow keys are not in this pack (gaps menu-anchor, menu-arrow-keys). Each menu is a relative column holding its trigger and its panel, and the panel is `position: absolute` under the trigger (top 100% + sideOffset 8, left -4 = alignOffset).
// The root holds one on-off state per menu; a trigger toggles its own and turns the other off, so opening one closes the other, as Radix does. A click outside and Escape do not close a menu (gap popup-outside-click: no outside-click or key handling on a state panel); hovering the other trigger does not switch, rows do nothing when chosen, and the rows are plain rows with no menu roles (gap menu-roles).
// Every style's content opens with fade-in, zoom-in-95 and slide-in-from-top-2 (150 ms in new-york, `duration-100` in nova and rhea) and closes with fade-out and zoom-out-95: a block shown by a state layer plays core's `opening` both ways (the curve is core's `out`, gap dialog-ease-curve). New York's content has no closing animation in shadcn; the kit's fades out too (kept on purpose). Nova's and rhea's content is opaque (`bg-popover`): the translucent `cn-menu-translucent` is shadcn's opt-in `menuColor`, which the CLI strips for the default (transform-menu.ts).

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

  const other = (id: string) => MENUS.find((m) => m.id !== id)!.id

  const item = (menu: string, row: Row): Node => ({
    id: `${menu}${row.id}`,
    kind: 'row',
    name: row.words,
    slot: {},
    style: {
      base: {
        align: 'center',
        cursor: 'default',
        gap: v.item.gap,
        padding: [v.item.py, v.item.px, v.item.py, v.item.px],
        radius: v.item.radius,
        ...(v.item.minH ? { minHeight: px(v.item.minH) } : {}),
        ...(row.disabled ? { opacity: 0.5 } : {}),
      },
      ...(row.disabled ? {} : { hover: { bg: tone(v.item.highlight.style, v.item.highlight.alpha), ...(v.item.highlight.style === 'accent' ? { color: c('accent-foreground') } : {}) } }),
      phone: { direction: 'row' },
    },
    children: [
      { ...text(`${menu}${row.id}t`, row.words, 'span', row.words, { size: 14, lineHeight: 20 / 14, weight: 400, nowrap: true, color: c('popover-foreground') }), slot: { grow: 1 } },
      ...(row.key ? [text(`${menu}${row.id}k`, 'Shortcut', 'span', row.key, { size: 12, lineHeight: 16 / 12, weight: 400, letterSpacing: 0.1, nowrap: true, color: c('muted-foreground') })] : []),
    ],
  })
  const separator = (menu: string): Node => ({
    id: `${menu}separator`,
    kind: 'column',
    name: 'Separator',
    slot: {},
    style: { base: { height: px(1), margin: [4, -4, 4, -4], bg: v.separator.style === 'border' ? tone('border', v.separator.alpha) : tone('foreground', v.separator.alpha) } },
  })

  const open = { hidden: false, opacity: 1, scale: 1, move: { x: px(0), y: px(0) } }
  const panel = (m: (typeof MENUS)[number]): Node => ({
    id: `${m.id}panel`,
    kind: 'column',
    name: `${m.label} menu`,
    slot: {},
    style: {
      base: {
        hidden: true,
        position: 'absolute',
        inset: { left: px(-4), top: { n: 100, unit: '%' } },
        margin: [8, 0, 0, 0],
        z: 50,
        minWidth: px(v.content.minW),
        padding: 4,
        radius: v.content.radius,
        bg: tone('popover', v.content.alpha),
        color: c('popover-foreground'),
        ...(v.content.edge === 'border' ? { border: { width: 1, color: c('border') } } : {}),
        shadow: [...edgeShadow(v.content.ring.light), ...lift],
        ...(v.content.opens ? { opacity: 0, scale: 0.95, move: { x: px(0), y: px(-8) }, origin: 'top-left', transition: { what: 'all', ms: style === 'new-york' ? 150 : 100, ease: 'out', opening: true } } : {}),
      },
      ...(v.content.edge === 'ring' && v.content.ring.light !== v.content.ring.dark ? { dark: { shadow: [...edgeShadow(v.content.ring.dark), ...lift] } } : {}),
      when: [{ state: m.id, is: 'on', decl: v.content.opens ? open : { hidden: false } }],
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
      props: { label: m.label },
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
      on: [{ on: 'click', do: { toggle: m.id } }, { on: 'click', do: { set: other(m.id), to: 'off' } }],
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
      "shadcn's Menubar: a bar of File and Edit, each opening a panel of items with shortcuts, a disabled item and a separator (the docs' Basic example). Site only. A click opens a panel and closes the other. Nothing else does: no hover, arrow keys, Escape or click outside, and a row does nothing when chosen. Settings: fileLabel, editLabel (the triggers).",
    // one look: a layer open at load cannot take core's anchor, so the docs and the gallery click the File trigger open
    looks: [{ id: 'default', name: 'Default', tree: tree() }],
    settings: [label('fileLabel', 'File trigger', 'filetrigger.props.label'), label('editLabel', 'Edit trigger', 'edittrigger.props.label')],
  }
}

export const menubar: BlockDef = menubarKit('new-york')
