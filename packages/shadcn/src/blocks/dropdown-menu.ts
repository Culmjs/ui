import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c } from '../palette.ts'
import { menuValues } from '../styles/dropdown-menu.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { expandedTrigger, place, shadowOf, type Decl } from './popup.ts'

// shadcn.dropdown-menu: shadcn v4 dropdown-menu.tsx at c666d3cf in the style's numbers (styles/dropdown-menu.ts), with the docs demos' trigger (an outline button "Open") and three menus: `default` (the demo: a label, items with shortcuts, a disabled item, a submenu), `checkboxes` and `radio`.
// A state panel (see popup.ts): the trigger toggles the state `shown`; Escape from inside closes it. An item is a row with a hover fill (shadcn's `focus:bg-accent`: Base and Radix focus an item as the pointer moves over it). No arrow-key movement along the items (core plan 1.35), no outside-click close, no typeahead (gap dropdown-menu-keys).
// The submenu is a nested state panel: the sub-trigger's wrapper holds a state `sub` that its own `hover` trigger sets; the panel hangs from the wrapper's right edge. Its place (Radix's alignOffset) is not read against a reference (gap dropdown-menu-sub-place).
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
export function dropdownMenuKit(style: StyleName): BlockDef {
  const v = menuValues[style]
  const { styleOf } = buttonKit(style)
  // a row's parts are named by the row's words (`tprofile`, `kprofile`), so changing one row never renumbers another; 1 to 20 letters and digits
  const id = (p: string, key = '') => `${p}${key.toLowerCase().replace(/[^a-z0-9]/g, '')}`.slice(0, 20)
  const text = (nid: string, name: string, words: string, base: Decl): Node => ({ id: nid, kind: 'text', name, slot: {}, props: { level: 'p', runs: [{ text: words }] }, style: { base: { margin: 0, ...base } } })
  // `flex: 1` on the label (a `width: fill` shrinks the shortcut's box, so its text hangs into the item's padding)
  const grow = (node: Node): Node => ({ ...node, slot: { grow: 1 } })
  const body = { size: 14, lineHeight: 20 / 14 }
  const hover = { bg: c('accent'), color: c('accent-foreground') }
  /** the indicator of a check or radio item that is on: a 16 px check (nova and rhea draw a check for both), or new-york's 8 px dot for a radio, 8 px in from the item's edge */
  const indicator = (row: Row & { t: 'check' | 'radio' }): Node | undefined => {
    if (!row.on) return undefined
    const dot = style === 'new-york' && row.t === 'radio'
    const size = dot ? 8 : 16
    // new-york: a 14 px box at left-2 holds the icon centred; the others hang the icon 8 px from the right edge
    const x = v.check.side === 'left' ? { left: px(v.check.offset + (14 - size) / 2) } : { right: px(v.check.offset) }
    const common = { position: 'absolute' as const, inset: { ...x, top: { n: 50, unit: '%' as const } }, margin: [-size / 2, 0, 0, 0] as [number, number, number, number] }
    return dot
      ? { id: id('x', row.text), kind: 'column', name: 'Indicator', slot: {}, style: { base: { ...common, width: px(size), height: px(size), radius: size / 2, bg: c('popover-foreground') } } }
      : { id: id('x', row.text), kind: 'icon', name: 'Indicator', slot: {}, props: { name: 'check' }, style: { base: { ...common, size, width: px(size) } } }
  }
  // a row folds to a column on a phone unless its phone layer says row: shadcn's item never folds (the shortcut stays at the end)
  const phoneRow = { phone: { direction: 'row' as const } }
  const itemBase = (extra: Decl = {}): Decl =>
    ({
      position: 'relative',
      direction: 'row',
      align: 'center',
      gap: v.item.gap,
      padding: [v.item.py, v.item.px, v.item.py, v.item.px],
      radius: v.item.radius,
      ...(v.item.minH ? { minHeight: px(v.item.minH) } : {}),
      cursor: 'default',
      ...body,
      ...extra,
    }) as Decl
  const ring = { x: 0, y: 0, blur: 0, spread: 1, color: c('card-ring') }
  /** a menu panel: the content (a submenu has `shadow-lg` in every style) */
  const panel = (rows: Row[], state: string, base: Decl, shown: Decl, main: boolean): Node => {
    const lg = !main || v.shadow === 'lg'
    const shadow = shadowOf(lg ? 'lg' : 'md')
    return {
      id: main ? 'panel' : 'subpanel',
      kind: 'column',
      name: main ? 'Content' : 'Submenu',
      slot: {},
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
          transition: { what: 'all', ms: v.ms, ease: 'out', opening: true },
        } as Decl,
        when: [{ state, is: 'on', decl: shown }],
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
        return {
          id: id('i', r.text),
          kind: 'row',
          name: r.text,
          slot: {},
          style: { base: itemBase(r.disabled ? { opacity: 0.5 } : {}), ...phoneRow, ...(r.disabled ? {} : { hover }) },
          children: [grow(text(id('t', r.text), 'Text', r.text, {})), ...(r.shortcut ? [text(id('k', r.text), 'Shortcut', r.shortcut, { size: 12, lineHeight: 16 / 12, letterSpacing: 0.1, nowrap: true, color: c('muted-foreground') })] : [])],
        }
      case 'check':
      case 'radio': {
        const pad = v.check.side === 'left' ? [v.item.py, v.item.px, v.item.py, v.check.pad] : [v.item.py, v.check.pad, v.item.py, v.item.px]
        const off = r.t === 'check' && r.disabled
        const tick = indicator(r)
        return {
          id: id('i', r.text),
          kind: 'row',
          name: r.text,
          slot: {},
          style: { base: itemBase({ padding: pad as never, ...(off ? { opacity: 0.5 } : {}) }), ...phoneRow, ...(off ? {} : { hover }) },
          children: [grow(text(id('t', r.text), 'Text', r.text, {})), ...(tick ? [tick] : [])],
        }
      }
      case 'sub': {
        const at = place('right', 'start', 0)
        return {
          id: id('s', r.text),
          kind: 'column',
          name: r.text,
          slot: {},
          state: [{ name: 'sub', values: 'on-off', initial: 'off' }],
          style: { base: { position: 'relative' } },
          on: [{ on: 'hover', do: { set: 'sub', to: 'on' } }],
          children: [
            {
              id: id('st', r.text),
              kind: 'row',
              name: 'Sub trigger',
              slot: {},
              style: { base: itemBase(), ...phoneRow, hover, when: [{ state: 'sub', is: 'on', decl: hover }] },
              children: [grow(text(id('t', r.text), 'Text', r.text, {})), { id: id('c', r.text), kind: 'icon', name: 'Chevron', slot: {}, props: { name: 'chevron-right' }, style: { base: { size: 16, width: px(16), ...(style === 'new-york' ? { color: c('muted-foreground') } : {}) } } }],
            },
            panel(r.items, 'sub', { ...at.base, margin: [v.subTop, 0, 0, 0] }, at.shown, false),
          ],
        }
      }
    }
  }
  const tree = (menu: string): Node => {
    const at = place('bottom', 'start', 4)
    return {
      id: 'root',
      kind: 'column',
      name: 'Dropdown menu',
      slot: {},
      state: [{ name: 'shown', values: 'on-off', initial: 'off' }],
      style: { base: { position: 'relative', width: 'fit' } },
      children: [
        { id: 'trigger', kind: 'button', name: 'Trigger', slot: {}, props: { label: 'Open' }, style: expandedTrigger(style, 'shown', styleOf('outline')), on: [{ on: 'click', do: { toggle: 'shown' } }] },
        panel(MENUS[menu], 'shown', at.base, at.shown, true),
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
      "An outline button that opens a menu: a state panel under the button; Escape closes it. Rows are items (hover fill), labels, separators, check or radio items and a submenu that opens on hover. Choosing a row does nothing: no item closes the menu, no check or radio row changes, no row takes the keyboard, and a screen reader reads paragraphs, not a menu. No outside-click close, flip or shift. Looks: default (account menu), checkboxes, radio. Settings: label.",
    looks: Object.keys(MENUS).map((menu) => ({ id: menu, name: NAMES[menu], tree: tree(menu) })),
    settings: [
      t('label', 'Trigger label', 'trigger.props.label'),
    ],
  }
}

export const dropdownMenuBlock: BlockDef = dropdownMenuKit('new-york')
