import type { BlockDef, Node, Setting, StateDecl, TriggerDo } from '@culmjs/core'
import { c, ringOf } from '../palette.ts'
import { menuValues } from '../styles/dropdown-menu.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { iconShape, type IconName } from './icon-shape.ts'
import { menuItemParts } from './menu-item.ts'
import { anchoredPlace, expandedFill, shadowOf, type Decl } from './popup.ts'

// shadcn.dropdown-menu: shadcn v4 dropdown-menu.tsx at c666d3cf in the style's numbers (styles/dropdown-menu.ts), with the docs demos' trigger (an outline button "Open") and three menus: `default` (the demo: a label, items with shortcuts, a disabled item, a submenu), `checkboxes` and `radio`.
// The menu is core's anchored popover layer (`layer: 'popover-auto'`, `anchor`, `keys: 'arrows'`): it opens against its trigger, flips at the window's edge, closes on Escape and on a click outside, and the arrow keys, Home and End move between the items (the browser's own focus, no roles). In an open menu the pointer moves the focus too (core beta.10), so the row under the pointer is the focused row and one fill is all.
// An item is a row (the fill: shadcn's `focus:bg-accent`, here the row's `focusWithin`) holding its button in the flow, so a long label grows the row, and the shortcut or the chevron placed absolutely after it (the button is above it, so a click over the shortcut acts, and a screen reader reads the item, then the shortcut). A click or Enter acts and closes the menu (`hide-popover`).
// A check item toggles its own on-off state and a radio item sets the group's, and the indicator is shown by that state; a check or radio item closes the menu in New York (Radix) and keeps it open in Nova and Rhea (Base). The submenu is a second anchored layer opened by its sub-trigger (`openOn: 'hover'`: the pointer resting on it for 150 ms, a click, Enter or ArrowRight; ArrowLeft and Escape close it and give the focus back to the sub-trigger, which stays lit while it is open: core's `expanded` layer).
export type Row =
  | { t: 'label'; text: string }
  | { t: 'item'; text: string; shortcut?: string; disabled?: boolean; icon?: IconName; destructive?: boolean }
  | { t: 'sep' }
  | { t: 'sub'; text: string; items: Row[]; width?: number }
  | { t: 'check'; text: string; on?: boolean; disabled?: boolean }
  | { t: 'radio'; text: string; on?: boolean; group?: string }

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
/** the right padding of every item of the fixed-width menu: room for the longest shortcut, so one padding (and one rule) serves them all */
const SHORTCUT_PAD = 44
const pct = (n: number) => ({ n, unit: '%' as const })
export type MenuRow = Row
export type MenuParts = { panel: (rows: Row[], base: Decl, open: Decl, main: boolean, states: StateDecl[], o?: { id?: string; group?: string; width?: number; closes?: boolean; logical?: boolean }) => Node; at: ReturnType<typeof anchoredPlace>; id: (p: string, key?: string) => string }
/** What shadcn.ai.model-selector and .prompt-input draw their menus from: a menu's panel on core's anchored layer (with its own panel id, radio group and width), placed under its trigger as the dropdown menu's is. */
export const menuParts = (style: StyleName): MenuParts => build(style).parts
export const dropdownMenuKit = (style: StyleName): BlockDef => build(style).block
function build(style: StyleName): { block: BlockDef; parts: MenuParts } {
  const v = menuValues[style]
  const { styleOf } = buttonKit(style)
  // a row's parts are named by the row's words (`tprofile`, `kprofile`), so changing one row never renumbers another; 1 to 20 letters and digits
  const id = (p: string, key = '') => `${p}${key.toLowerCase().replace(/[^a-z0-9]/g, '')}`.slice(0, 20)
  const body = { size: 14, lineHeight: 20 / 14 }
  /** a row's height: the line and the padding, at least the style's minimum (the item's button, in the flow, gives the row its height) */
  const rowH = Math.max(v.item.minH, 20 + 2 * v.item.py)
  const stateOf = (r: Row & { t: 'check' | 'radio' }, group = 'position') => (r.t === 'check' ? id('c', r.text) : (r.group ?? group))
  /** the indicator of a check or radio item: a 16 px check (nova and rhea draw a check for both), or new-york's 8 px dot for a radio, 8 px in from the item's edge. Shown by the state of its item: hidden in base. */
  const indicator = (row: Row & { t: 'check' | 'radio' }, group = 'position', logical = false): Node => {
    const dot = style === 'new-york' && row.t === 'radio'
    const size = dot ? 8 : 16
    // new-york: a 14 px box at left-2 holds the icon centred; the others hang the icon 8 px from the right edge
    const x = v.check.side === 'left' ? { left: px(v.check.offset + (14 - size) / 2) } : { right: px(v.check.offset) }
    const common = { hidden: true, position: 'absolute' as const, inset: { ...x, top: pct(50) }, margin: [-size / 2, 0, 0, 0] as [number, number, number, number] }
    const when = [{ state: stateOf(row, group), is: row.t === 'check' ? 'on' : id('', row.text), decl: { hidden: false } }]
    // core mirrors a right-to-left page's padding but not its `inset`; a placement's start and end follow the page
    if (logical && !dot)
      return { id: id('x', row.text), kind: 'icon', name: 'Indicator', slot: {}, props: { name: 'check' }, placement: { mode: 'behind', from: v.check.side === 'left' ? 'start' : 'end', x: v.check.side === 'left' ? v.check.offset + (14 - size) / 2 : v.check.offset, y: (rowH - size) / 2 }, style: { base: { hidden: true, size, width: px(size) }, when } }
    return dot
      ? { id: id('x', row.text), kind: 'column', name: 'Indicator', slot: {}, style: { base: { ...common, width: px(size), height: px(size), radius: size / 2, bg: c('popover-foreground') }, when } }
      : { id: id('x', row.text), kind: 'icon', name: 'Indicator', slot: {}, props: { name: 'check' }, style: { base: { ...common, size, width: px(size) }, when } }
  }
  const { hit, itemRow, shortcut } = menuItemParts(v.item, rowH, body, { bg: c('accent'), fg: c('accent-foreground') })
  // shadcn.context-menu's destructive item: its words in the destructive colour, its fill a tint of it (the dark tint is 20 % in shadcn; a state layer has one colour, gap destructive-dark-fill)
  const danger = menuItemParts(v.item, rowH, body, { bg: { style: 'shadcn-destructive', alpha: 0.1 } })
  /** shadcn keeps the sub-trigger lit while its submenu is open (`data-open:bg-accent`): core's `expanded` layer of the button that opens it, whoever has the focus */
  const subTrigger = (b: Node): Node => ({ ...b, style: { ...b.style, expanded: { bg: c('accent'), color: c('accent-foreground') } } as never })
  const rg = ringOf(style === 'rhea' ? 'card-ring-rhea' : 'card-ring')
  const ring = { x: 0, y: 0, blur: 0, spread: 1, color: rg.light }
  const darkOf = (shadow: any[]) => (rg.dark ? { dark: { shadow: [{ ...ring, color: rg.dark }, ...shadow] } } : {})
  /** a menu panel: an anchored popover layer. `states` are the on-off and choice states of its check and radio items. */
  const panel = (rows: Row[], base: Decl, open: Decl, main: boolean, states: StateDecl[], o: { id?: string; group?: string; width?: number; closes?: boolean; /** the check follows the page's direction */ logical?: boolean } = {}): Node => {
    const lg = !main || v.shadow === 'lg'
    const shadow = shadowOf(lg ? 'lg' : 'md')
    return {
      id: o.id ?? (main ? 'panel' : 'subpanel'),
      kind: 'column',
      name: main ? 'Content' : 'Submenu',
      slot: {},
      props: { layer: 'popover-auto', keys: 'arrows' },
      ...(states.length ? { state: states } : {}),
      style: {
        base: {
          ...base,
          width: main ? px(o.width ?? v.width) : o.width ? px(o.width) : 'fit',
          ...(main ? {} : { minWidth: px(96) }),
          padding: 4,
          radius: v.radius,
          bg: c('popover'),
          color: c('popover-foreground'),
          ...(v.edge === 'border' ? { border: { width: 1, color: c('border') }, shadow } : { shadow: [ring, ...shadow] }),
          transition: { what: 'all', ms: v.ms, ease: 'ease', opening: true },
        } as Decl,
        ...(v.edge === 'ring' ? darkOf(shadow) : {}),
        open,
      },
      children: rows.map((r, i) => row(r, rows[i + 1], main, o.id ?? 'panel', o.group ?? 'position', o.closes ?? style === 'new-york', o.logical)),
    }
  }
  /** a lucide icon before an item's words, a stroked shape laid over the row (New York's icons are muted, the others take the words' colour) */
  const itemIcon = (nid: string, name: IconName, destructive?: boolean): Node => {
    const n = iconShape(nid, name, 0, 0)
    delete n.placement
    const colour = destructive ? c('destructive') : style === 'new-york' ? c('muted-foreground') : undefined
    if (colour) n.props = { ...n.props, stroke: { color: colour, width: 2 } }
    n.style!.base = { ...n.style!.base, position: 'absolute', inset: { left: px(v.item.px), top: pct(50) }, margin: [-8, 0, 0, 0] }
    return n
  }
  const row = (r: Row, next: Row | undefined, main: boolean, pid = 'panel', group = 'position', closes = style === 'new-york', logical = false): Node => {
    switch (r.t) {
      case 'label':
        return { id: id('lab', (r as { text: string }).text), kind: 'text', name: 'Label', slot: {}, props: { level: 'p', runs: [{ text: r.text }] }, style: { base: { margin: 0, padding: [v.label.py, v.label.px, v.label.py, v.label.px], size: v.label.size, lineHeight: v.label.line / v.label.size, weight: v.label.weight, ...(v.label.muted ? { color: c('muted-foreground') } : {}) } } }
      case 'sep':
        return { id: id('sep', next && 'text' in next ? next.text : 'end'), kind: 'column', name: 'Separator', slot: {}, style: { base: { height: px(1), margin: [4, -4, 4, -4], bg: v.separator.alpha === 1 ? c('border') : { style: 'shadcn-border', alpha: v.separator.alpha } } } }
      case 'item': {
        const parts = r.destructive ? danger : { hit, itemRow }
        const left = v.item.px + (r.icon ? 16 + v.item.gap : 0)
        const item = parts.itemRow(id('i', r.text), r.text, r.disabled, [
          parts.hit(id('t', r.text), r.text, { command: 'hide-popover', opens: pid }, [0, main ? SHORTCUT_PAD : v.item.px, 0, left], r.disabled),
          ...(r.shortcut ? [shortcut(id('k', r.text), r.shortcut)] : []),
          ...(r.icon ? [itemIcon(id('g', r.text), r.icon, r.destructive)] : []),
        ])
        return r.destructive ? { ...item, style: { ...item.style, base: { ...item.style!.base, color: c('destructive') } } as never } : item
      }
      case 'check':
      case 'radio': {
        const pad = (v.check.side === 'left' ? [0, v.item.px, 0, v.check.pad] : [0, v.check.pad, 0, v.item.px]) as [number, number, number, number]
        const off = r.t === 'check' && r.disabled
        const act: TriggerDo = r.t === 'check' ? { step: stateOf(r), by: 1 as const, over: ['off', 'on'] } : { set: stateOf(r, group), to: id('', r.text) }
        return itemRow(id('i', r.text), r.text, off, [
          indicator(r, group, logical),
          hit(id('t', r.text), r.text, closes ? { command: 'hide-popover', opens: pid } : {}, pad, off, off ? undefined : [{ on: 'click', do: act }]),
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
              { id: id('c', r.text), kind: 'icon', name: 'Chevron', slot: {}, props: { name: 'chevron-right' }, style: { base: { position: 'absolute', inset: { right: px(v.item.px), top: pct(50) }, margin: [-8, 0, 0, 0], size: 16, width: px(16), ...(style === 'new-york' ? { color: c('muted-foreground') } : {}) } } },
              subTrigger(hit(id('t', r.text), r.text, { command: 'toggle-popover', opens: 'subpanel', openOn: 'hover' }, [0, v.item.px + 24, 0, v.item.px])),
            ]),
            panel(r.items, { ...at.base, ...(v.subTop ? { move: { x: at.base.move!.x, y: px(0) } } : {}) }, { ...at.open, ...(v.subTop ? { move: { x: px(0), y: px(v.subTop) } } : {}) }, false, [], { width: r.width }),
          ],
        }
      }
    }
  }
  const tree = (menu: string): Node => {
    const at = anchoredPlace('bottom', 'start', 4)
    const rows = MENUS[menu]
    const states: StateDecl[] = rows.flatMap((r): StateDecl[] =>
      r.t === 'check' ? [{ name: id('c', r.text), values: ['off', 'on'], initial: r.on ? 'on' : 'off' }] : [],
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
        { id: 'trigger', kind: 'button', name: 'Trigger', slot: {}, props: { label: 'Open', command: 'toggle-popover', opens: 'panel' }, style: { ...styleOf('outline'), ...expandedFill(style) } },
        panel(rows, at.base, at.open, true, states),
      ],
    }
  }
  const t = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })
  const block: BlockDef = {
    id: 'shadcn.dropdown-menu',
    version: 1,
    name: 'Dropdown menu',
    category: 'containers',
    guide:
      "An outline button that opens a menu: an anchored popover that flips at the window's edge, closes on Escape or a click outside. The arrow keys, Home and End move between items and the pointer moves the focus; a click or Enter on one closes it; a check item toggles and a radio item chooses (Nova and Rhea keep it open, as Base does). A submenu opens on hover, click, Enter or ArrowRight. Items are buttons: no menu roles, no typeahead. Looks: default, checkboxes, radio. Setting: label. Site only.",
    looks: Object.keys(MENUS).map((menu) => ({ id: menu, name: NAMES[menu], tree: tree(menu) })),
    settings: [
      t('label', 'Trigger label', 'trigger.props.label'),
    ],
  }
  return { block, parts: { panel, at: anchoredPlace('bottom', 'start', 4), id } }
}

export const dropdownMenuBlock: BlockDef = dropdownMenuKit('new-york')
