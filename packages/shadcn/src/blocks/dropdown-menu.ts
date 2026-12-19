import type { BlockDef, Node, Setting, StateDecl } from '@culmjs/core'
import { c, TRANSPARENT } from '../palette.ts'
import { menuValues } from '../styles/dropdown-menu.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { anchoredPlace, shadowOf, type Decl } from './popup.ts'

// shadcn.dropdown-menu: shadcn v4 dropdown-menu.tsx at c666d3cf in the style's numbers (styles/dropdown-menu.ts), with the docs demos' trigger (an outline button "Open") and three menus: `default` (the demo: a label, items with shortcuts, a disabled item, a submenu), `checkboxes` and `radio`.
// The menu is core's anchored popover layer (`layer: 'popover-auto'`, `anchor`, `keys: 'arrows'`): it opens against its trigger, flips at the window's edge, closes on Escape and on a click outside, and the arrow keys, Home and End move between the items (the browser's own focus, no roles).
// An item is a row (the fill: shadcn's `focus:bg-accent`, here the pointer's hover and the keyboard's focus-within) holding a transparent button laid over it, so the whole row is the button (a click or Enter acts and closes the menu: `hide-popover`) and the shortcut, a text beneath, shows through; the shortcut's own pixels are the button's too (the button is above it).
// A check item toggles its own on-off state and a radio item sets the group's, and the indicator is shown by that state; both close the menu, as Radix's items do. The submenu is a second anchored layer opened by its sub-trigger's click or Enter (not by hover or the arrow keys: gap dropdown-menu-sub-hover).
type Row =
  | { t: 'label'; text: string }
  | { t: 'item'; text: string; shortcut?: string; disabled?: boolean }
  | { t: 'sep' }
  | { t: 'sub'; text: string; items: Row[] }
  | { t: 'check'; text: string; on?: boolean; disabled?: boolean }
  | { t: 'radio'; text: string; on?: boolean }

const MENUS: Record<string, Row[]> = {
  default: [
    { t: 'label', text: 'My Account' },
    { t: 'item', text: 'Profile', shortcut: '⇧⌘P' },
    { t: 'item', text: 'Billing', shortcut: '⌘B' },
    { t: 'item', text: 'Settings', shortcut: '⌘S' },
    { t: 'item', text: 'Keyboard shortcuts', shortcut: '⌘K' },
    { t: 'sep' },
    { t: 'item', text: 'Team' },
    { t: 'sub', text: 'Invite users', items: [{ t: 'item', text: 'Email' }, { t: 'item', text: 'Message' }, { t: 'sep' }, { t: 'item', text: 'More...' }] },
    { t: 'item', text: 'New Team', shortcut: '⌘+T' },
    { t: 'sep' },
    { t: 'item', text: 'GitHub' },
    { t: 'item', text: 'Support' },
    { t: 'item', text: 'API', disabled: true },
    { t: 'sep' },
    { t: 'item', text: 'Log out', shortcut: '⇧⌘Q' },
  ],
  checkboxes: [
    { t: 'label', text: 'Appearance' },
    { t: 'sep' },
    { t: 'check', text: 'Status Bar', on: true },
    { t: 'check', text: 'Activity Bar', disabled: true },
    { t: 'check', text: 'Panel' },
  ],
  radio: [
    { t: 'label', text: 'Panel Position' },
    { t: 'sep' },
    { t: 'radio', text: 'Top' },
    { t: 'radio', text: 'Bottom', on: true },
    { t: 'radio', text: 'Right' },
  ],
}
const NAMES: Record<string, string> = { default: 'Default', checkboxes: 'Checkboxes', radio: 'Radio group' }

const px = (n: number) => ({ n, unit: 'px' as const })
const pct = (n: number) => ({ n, unit: '%' as const })
export function dropdownMenuKit(style: StyleName): BlockDef {
  const v = menuValues[style]
  const { styleOf } = buttonKit(style)
  // a row's parts are named by the row's words (`tprofile`, `kprofile`), so changing one row never renumbers another; 1 to 20 letters and digits
  const id = (p: string, key = '') => `${p}${key.toLowerCase().replace(/[^a-z0-9]/g, '')}`.slice(0, 20)
  const text = (nid: string, name: string, words: string, base: Decl): Node => ({ id: nid, kind: 'text', name, slot: {}, props: { level: 'p', runs: [{ text: words }] }, style: { base: { margin: 0, ...base } } })
  const body = { size: 14, lineHeight: 20 / 14 }
  const hover = { bg: c('accent'), color: c('accent-foreground') }
  /** a row's height: the line and the padding, at least the style's minimum (the button over it has no height of its own) */
  const rowH = Math.max(v.item.minH, 20 + 2 * v.item.py)
  const stateOf = (r: Row & { t: 'check' | 'radio' }) => (r.t === 'check' ? id('c', r.text) : 'position')
  /** the indicator of a check or radio item: a 16 px check (nova and rhea draw a check for both), or new-york's 8 px dot for a radio, 8 px in from the item's edge. Shown by the state of its item: hidden in base. */
  const indicator = (row: Row & { t: 'check' | 'radio' }): Node => {
    const dot = style === 'new-york' && row.t === 'radio'
    const size = dot ? 8 : 16
    // new-york: a 14 px box at left-2 holds the icon centred; the others hang the icon 8 px from the right edge
    const x = v.check.side === 'left' ? { left: px(v.check.offset + (14 - size) / 2) } : { right: px(v.check.offset) }
    const common = { hidden: true, position: 'absolute' as const, inset: { ...x, top: pct(50) }, margin: [-size / 2, 0, 0, 0] as [number, number, number, number] }
    const when = [{ state: stateOf(row), is: row.t === 'check' ? 'on' : id('', row.text), decl: { hidden: false } }]
    return dot
      ? { id: id('x', row.text), kind: 'column', name: 'Indicator', slot: {}, style: { base: { ...common, width: px(size), height: px(size), radius: size / 2, bg: c('popover-foreground') }, when } }
      : { id: id('x', row.text), kind: 'icon', name: 'Indicator', slot: {}, props: { name: 'check' }, style: { base: { ...common, size, width: px(size) }, when } }
  }
  /** the button laid over a row: the whole row is the click, Enter and arrow-key target. `acts` is what a click does besides closing the menu. */
  const hit = (nid: string, label: string, extra: Record<string, unknown>, pad: [number, number, number, number], disabled?: boolean, on?: Node['on']): Node => ({
    id: nid,
    kind: 'button',
    name: 'Item',
    slot: {},
    props: { label, ...extra, ...(disabled ? { disabled: true } : {}) },
    ...(on ? { on } : {}),
    style: {
      base: { position: 'absolute', inset: { left: px(0), top: px(0), right: px(0), bottom: px(0) }, width: 'fill', height: pct(100), justify: 'start', align: 'center', padding: pad, radius: v.item.radius, bg: TRANSPARENT, color: c('popover-foreground'), cursor: 'default', ...body, weight: 400 } as Decl,
      ...(disabled ? {} : { hover: { color: c('accent-foreground') }, // the focus mark is the row's fill (focusWithin); core wants the button itself to keep a mark when it drops its outline, so it takes a 1 px accent ring, the row's own colour
      focus: { color: c('accent-foreground'), outline: 'none', shadow: [{ x: 0, y: 0, blur: 0, spread: 1, color: c('accent') }] } }),
    } as never,
  })
  /** a row's own style: the fill under the pointer and under keyboard focus, the height, the shortcut's side */
  const itemRow = (nid: string, name: string, disabled: boolean | undefined, children: Node[], on?: Node['on'], end?: boolean): Node => ({
    id: nid,
    kind: 'row',
    name,
    slot: {},
    style: {
      base: { position: 'relative', direction: 'row', align: 'center', ...(end ? { justify: 'end' } : {}), gap: v.item.gap, padding: [0, v.item.px, 0, v.item.px], height: px(rowH), radius: v.item.radius, cursor: 'default', ...body, ...(disabled ? { opacity: 0.5 } : {}) } as Decl,
      phone: { direction: 'row' as const },
      ...(disabled ? {} : { hover, focusWithin: hover }),
    } as never,
    ...(on ? { on } : {}),
    children,
  })
  const shortcut = (key: string, words: string) => ({ ...text(id('k', key), 'Shortcut', words, { size: 12, lineHeight: 16 / 12, letterSpacing: 0.1, nowrap: true, color: c('muted-foreground') }), slot: { grow: 1 }, style: { base: { margin: 0, size: 12, lineHeight: 16 / 12, letterSpacing: 0.1, nowrap: true, color: c('muted-foreground'), textAlign: 'end' } } as never })
  const ring = { x: 0, y: 0, blur: 0, spread: 1, color: c('card-ring') }
  /** a menu panel: an anchored popover layer. `states` are the on-off and choice states of its check and radio items. */
  const panel = (rows: Row[], base: Decl, open: Decl, main: boolean, states: StateDecl[]): Node => {
    const lg = !main || v.shadow === 'lg'
    const shadow = shadowOf(lg ? 'lg' : 'md')
    return {
      id: main ? 'panel' : 'subpanel',
      kind: 'column',
      name: main ? 'Content' : 'Submenu',
      slot: {},
      props: { layer: 'popover-auto', keys: 'arrows' },
      ...(states.length ? { state: states } : {}),
      style: {
        base: {
          ...base,
          width: main ? px(v.width) : 'fit',
          ...(main ? {} : { minWidth: px(96) }),
          padding: 4,
          radius: v.radius,
          bg: c('popover'),
          color: c('popover-foreground'),
          ...(v.edge === 'border' ? { border: { width: 1, color: c('border') }, shadow } : { shadow: [ring, ...shadow] }),
          transition: { what: 'all', ms: v.ms, ease: 'ease', opening: true },
        } as Decl,
        open,
      },
      children: rows.map((r, i) => row(r, rows[i + 1])),
    }
  }
  const row = (r: Row, next?: Row): Node => {
    switch (r.t) {
      case 'label':
        return { id: id('lab', (r as { text: string }).text), kind: 'text', name: 'Label', slot: {}, props: { level: 'p', runs: [{ text: r.text }] }, style: { base: { margin: 0, padding: [v.label.py, v.label.px, v.label.py, v.label.px], size: v.label.size, lineHeight: v.label.line / v.label.size, weight: v.label.weight, ...(v.label.muted ? { color: c('muted-foreground') } : {}) } } }
      case 'sep':
        return { id: id('sep', next && 'text' in next ? next.text : 'end'), kind: 'column', name: 'Separator', slot: {}, style: { base: { height: px(1), margin: [4, -4, 4, -4], bg: v.separator.alpha === 1 ? c('border') : { style: 'shadcn-border', alpha: v.separator.alpha } } } }
      case 'item':
        return itemRow(id('i', r.text), r.text, r.disabled, [
          ...(r.shortcut ? [shortcut(r.text, r.shortcut)] : []),
          hit(id('t', r.text), r.text, { command: 'hide-popover', opens: 'panel' }, [0, v.item.px, 0, v.item.px], r.disabled),
        ])
      case 'check':
      case 'radio': {
        const pad = (v.check.side === 'left' ? [0, v.item.px, 0, v.check.pad] : [0, v.check.pad, 0, v.item.px]) as [number, number, number, number]
        const off = r.t === 'check' && r.disabled
        const act = r.t === 'check' ? { toggle: stateOf(r) } : { set: 'position', to: id('', r.text) }
        return itemRow(id('i', r.text), r.text, off, [
          indicator(r),
          hit(id('t', r.text), r.text, { command: 'hide-popover', opens: 'panel' }, pad, off, off ? undefined : [{ on: 'click', do: act }]),
        ])
      }
      case 'sub': {
        const at = anchoredPlace('right', 'start', 0)
        return {
          id: id('s', r.text),
          kind: 'column',
          name: r.text,
          slot: {},
          style: { base: {} },
          children: [
            itemRow(id('st', r.text), 'Sub trigger', false, [
              { id: id('c', r.text), kind: 'icon', name: 'Chevron', slot: {}, props: { name: 'chevron-right' }, style: { base: { size: 16, width: px(16), ...(style === 'new-york' ? { color: c('muted-foreground') } : {}) } } },
              hit(id('t', r.text), r.text, { command: 'toggle-popover', opens: 'subpanel' }, [0, v.item.px, 0, v.item.px]),
            ], undefined, true),
            panel(r.items, { ...at.base, ...(v.subTop ? { move: { x: at.base.move!.x, y: px(0) } } : {}) }, { ...at.open, ...(v.subTop ? { move: { x: px(0), y: px(v.subTop) } } : {}) }, false, []),
          ],
        }
      }
    }
  }
  const tree = (menu: string): Node => {
    const at = anchoredPlace('bottom', 'start', 4)
    const rows = MENUS[menu]
    const states: StateDecl[] = rows.flatMap((r): StateDecl[] =>
      r.t === 'check' ? [{ name: id('c', r.text), values: 'on-off', initial: r.on ? 'on' : 'off' }] : [],
    )
    const radios = rows.filter((r): r is Row & { t: 'radio' } => r.t === 'radio')
    if (radios.length) states.push({ name: 'position', values: radios.map((r) => id('', r.text)), initial: id('', (radios.find((r) => r.on) ?? radios[0]).text) })
    return {
      id: 'root',
      kind: 'column',
      name: 'Dropdown menu',
      slot: {},
      style: { base: { width: 'fit' } },
      children: [
        { id: 'trigger', kind: 'button', name: 'Trigger', slot: {}, props: { label: 'Open', command: 'toggle-popover', opens: 'panel' }, style: styleOf('outline') },
        panel(rows, at.base, at.open, true, states),
      ],
    }
  }
  const t = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })
  return {
    id: 'shadcn.dropdown-menu',
    version: 1,
    name: 'Dropdown menu',
    category: 'containers',
    guide:
      "An outline button that opens a menu: an anchored popover that flips at the window's edge and closes on Escape or a click outside. The arrow keys, Home and End move between items; a click or Enter on one closes it; a check item toggles, a radio item chooses; a submenu opens on click or Enter. Items are buttons: no menu roles, typeahead or hover-open. Looks: default, checkboxes, radio. Setting: label. Site only.",
    looks: Object.keys(MENUS).map((menu) => ({ id: menu, name: NAMES[menu], tree: tree(menu) })),
    settings: [
      t('label', 'Trigger label', 'trigger.props.label'),
    ],
  }
}

export const dropdownMenuBlock: BlockDef = dropdownMenuKit('new-york')
