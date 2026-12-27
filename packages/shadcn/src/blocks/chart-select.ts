import type { Node } from '@culmjs/core'
import { c, RING_ELSEWHERE, TRANSPARENT } from '../palette.ts'
import { menuValues } from '../styles/dropdown-menu.ts'
import { CHART, iconNode, px, text } from './chart-parts.ts'
import { menuItemParts } from './menu-item.ts'
import { anchoredPlace, shadowOf, type Decl } from './popup.ts'

// The Select of the area and pie demos (ui/select.tsx at c666d3cf, `SelectTrigger`: `flex items-center justify-between gap-2 rounded-lg border border-input bg-transparent px-3 py-2 text-sm shadow-xs dark:bg-input/30`, a chevron at 16 px and 50%): the kit has no select, so it is drawn from what it has (gap chart-interactive-select). The trigger is a row with the chosen item's words (one of them shown by the card's state, `when`); over it lies a button with no words of its own, drawn at no opacity until it has keyboard focus, whose focus ring is the row's (`focusWithin`), named for what it chooses, that opens a popover of buttons, one for each item, that set the state (core's anchored popover: Escape and a click outside close it, the arrow keys move). Radix's Select is a listbox with a typeahead and the chosen item announced; this is a menu of buttons and the chosen one is marked by its check only.

export type SelectItem = { value: string; label: string; swatch?: number }
const ring = { x: 0, y: 0, blur: 0, spread: 3, color: { style: 'shadcn-ring', alpha: 0.5 } }

/** `state`: the card's state the items set; `width`: the trigger's; `size`: the words' (14, or 12 where the item holds a swatch); `padLeft`: 12, or 10 (pie: `pl-2.5`). */
export function chartSelect(o: { /** what it chooses: the button's name */ label: string; state: string; panel: string; width: number; size: 12 | 14; padLeft: number; items: SelectItem[]; selected: string }): { trigger: Node; panel: Node } {
  const v = menuValues['new-york']
  // the trigger's words are one group for each item, shown while the card's state is that item; over them lies one button (a layer can be opened by one button only), at no opacity, and the row draws the focus ring for it (`focusWithin`)
  // forced colours drop that ring and repaint clear text, so the button holds no words (`iconOnly`: the label is its name), only a clear chevron over the row's, and shows itself on keyboard focus: core's outline then has opacity, and nothing changes at rest
  const word = (it: SelectItem, id: string): Node => ({
    id,
    kind: 'row',
    name: it.label,
    slot: {},
    style: { phone: { direction: 'row' }, base: { direction: 'row', align: 'center', gap: 8, hidden: it.value !== o.selected }, when: o.items.map((x) => ({ state: o.state, is: x.value, decl: { hidden: x.value !== it.value } })) },
    children: [...(it.swatch !== undefined ? [{ id: `${id}k`, kind: 'box', name: 'Swatch', slot: {}, style: { base: { width: px(12), height: px(12), radius: 2, bg: CHART[it.swatch % CHART.length] } } } as Node] : []), text(`${id}t`, 'p', it.label, { size: o.size, lineHeight: o.size === 14 ? 20 / 14 : 16 / 12, margin: 0, nowrap: true })],
  })
  const trigger: Node = {
    id: 'select',
    kind: 'row',
    name: 'Select',
    slot: {},
    style: {
      phone: { direction: 'row' },
      base: { direction: 'row', position: 'relative', align: 'center', justify: 'between', gap: 8, width: px(o.width), height: px(36), padding: [8, 12, 8, o.padLeft], radius: 10, border: { width: 1, color: c('input') }, shadow: { style: 'shadcn-shadow-xs' } },
      dark: { bg: c('input-30') },
      focusWithin: { shadow: [ring] },
    } as never,
    children: [
      { id: 'selectv', kind: 'row', name: 'Value', slot: {}, style: { phone: { direction: 'row' }, base: { direction: 'row', align: 'center' } }, children: o.items.map((it, i) => word(it, `sv${i}`)) },
      (() => { const ic = iconNode('selectc', 'chevron-down', 16, c('muted-foreground')); return { ...ic, style: { base: { ...(ic.style!.base as object), opacity: 0.5 } } } as Node })(),
      // shortcut: a ring nothing shows, so core lets the outline go while the row draws the real one (gap focus-mark-on-ancestor); drop it when core counts an ancestor's focusWithin ring
      // padding 11 puts the 16 px chevron on the row's (its 12 px padding, inside the 1 px border)
      { id: 'selectb', kind: 'button', name: o.label, slot: {}, props: { label: o.label, command: 'toggle-popover', opens: o.panel, icon: 'chevron-down', iconOnly: true }, style: { base: { position: 'absolute', inset: { left: px(0), top: px(0), right: px(0), bottom: px(0) }, radius: 10, opacity: 0, color: TRANSPARENT, justify: 'end', padding: [0, 11, 0, 0], iconSize: 16 }, focus: { ...RING_ELSEWHERE, opacity: 1 } } },
    ],
  }
  const body = { size: 14, lineHeight: 20 / 14 }
  const { hit, itemRow } = menuItemParts({ gap: 8, px: 8, py: 6, radius: 8 }, 32, body, { bg: c('accent'), fg: c('accent-foreground') })
  const at = anchoredPlace('bottom', 'end', 4)
  const panel: Node = {
    id: o.panel,
    kind: 'column',
    name: 'Content',
    slot: {},
    props: { layer: 'popover-auto', keys: 'arrows' },
    style: {
      base: { ...(at.base as Decl), width: 'fit', minWidth: px(Math.max(o.width - 2, 128)), padding: 4, radius: 14, bg: c('popover'), color: c('popover-foreground'), border: { width: 1, color: c('border') }, shadow: shadowOf('md'), transition: { what: 'all', ms: v.ms, ease: 'ease', opening: true } } as Decl,
      open: at.open,
    },
    children: o.items.map((it, i) => itemRow(`si${i}`, it.label, false, [
      ...(it.swatch !== undefined ? [{ id: `si${i}k`, kind: 'box', name: 'Swatch', slot: {}, style: { base: { position: 'absolute', z: 2, inset: { left: px(8), top: px(10) }, width: px(12), height: px(12), radius: 2, bg: CHART[it.swatch % CHART.length] } } } as Node] : []),
      { id: `si${i}x`, kind: 'icon', name: 'Chosen', slot: {}, props: { name: 'check' }, style: { base: { hidden: true, position: 'absolute', z: 2, inset: { right: px(8), top: px(8) }, size: 16, width: px(16) }, when: [{ state: o.state, is: it.value, decl: { hidden: false } }] } } as Node,
      hit(`st${i}`, it.label, { command: 'hide-popover', opens: o.panel }, [0, 32, 0, it.swatch !== undefined ? 28 : 8], false, [{ on: 'click', do: { set: o.state, to: it.value } }]),
    ])),
  }
  return { trigger, panel }
}
