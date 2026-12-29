import type { Color, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import type { Decl } from './popup.ts'

// The item of a menu on core's anchored popover layer (shadcn.dropdown-menu, shadcn.menubar): a row that holds the item's button in the flow, so a long label grows the row, and the shortcut or chevron placed absolutely after it (the button is above it, so a click over the shortcut acts, and a screen reader reads the item, then the shortcut).
// The row takes the fill under the pointer (`hover`) and under keyboard focus (`focusWithin`); the button keeps core's focus mark off and draws a 1 px ring of the row's own colour, because core refuses `outline: none` on a button that leaves no mark.
export type MenuItemLook = { gap: number; px: number; py: number; radius: number }
const px = (n: number) => ({ n, unit: 'px' as const })
const pct = (n: number) => ({ n, unit: '%' as const })

/** What is laid over a row goes to one of its ends by `slot.align` and keeps off it by `margin`: both follow the page's direction (core mirrors margin, not `inset`). */
export const over = (end: boolean, from: number, up: number) => ({ inset: { top: pct(50) }, margin: (end ? [-up, from, 0, 0] : [-up, 0, 0, from]) as [number, number, number, number] })
export function menuItemParts(item: MenuItemLook, rowH: number, body: Decl, highlight: { bg: Color; fg?: Color }) {
  const hover = { bg: highlight.bg, ...(highlight.fg ? { color: highlight.fg } : {}) }
  const text = (nid: string, name: string, words: string, base: Decl): Node => ({ id: nid, kind: 'text', name, slot: {}, props: { level: 'p', runs: [{ text: words }] }, style: { base: { margin: 0, ...base } } })
  /**
   * the button of a row: the whole row is the click, Enter and arrow-key target. `pad` is its [top, right, bottom, left] padding; its top and bottom are the item's own.
   * It inherits the row's size, line height, weight, colour and cursor (a button's reset is `font: inherit; color: inherit`, and its fill is none), so none is written on it: 700 to 750 B less per menu.
   * `minHeight` only where the style's minimum is more than line and padding give (Rhea's 28 px is less than 32).
   */
  const hit = (nid: string, label: string, extra: Record<string, unknown>, pad: [number, number, number, number], disabled?: boolean, on?: Node['on']): Node => ({
    id: nid,
    kind: 'button',
    name: 'Item',
    slot: {},
    props: { label, ...extra, ...(disabled ? { disabled: true } : {}) },
    ...(on ? { on } : {}),
    style: {
      base: { position: 'relative', z: 1, width: 'fill', ...(rowH > 20 + 2 * item.py ? { minHeight: px(rowH) } : {}), justify: 'start', align: 'center', textAlign: 'start', padding: [item.py, pad[1], item.py, pad[3]], radius: item.radius } as Decl,
      ...(disabled ? {} : { focus: { outline: 'none', shadow: [{ x: 0, y: 0, blur: 0, spread: 1, color: highlight.bg }] } }),
    } as never,
  })
  /** a row's own style: its text, the fill under the pointer and under keyboard focus. A column, not a row: it holds the item's button, which fills it, and the shortcut or chevron laid over its end, so it needs no gap, padding or alignment */
  const itemRow = (nid: string, name: string, disabled: boolean | undefined, children: Node[], on?: Node['on']): Node => ({
    id: nid,
    kind: 'column',
    name,
    slot: {},
    style: {
      base: { position: 'relative', radius: item.radius, cursor: 'default', color: c('popover-foreground'), weight: 400, ...body, ...(disabled ? { opacity: 0.5 } : {}) } as Decl,
      // the pointer moves the focus inside a `keys` layer (core beta.10), so the row under the pointer is the focused row and one fill (`focusWithin`) is all: a `hover` fill as well would light the resting pointer's row beside the row the arrow keys moved to
      ...(disabled ? {} : { focusWithin: hover }),
    } as never,
    ...(on ? { on } : {}),
    children,
  })
  const shortcut = (nid: string, words: string): Node => ({ ...text(nid, 'Shortcut', words, { size: 12, lineHeight: 16 / 12, letterSpacing: 0.1, nowrap: true, color: c('muted-foreground') }), slot: { align: 'end' }, style: { base: { position: 'absolute', ...over(true, item.px, 8), size: 12, lineHeight: 16 / 12, letterSpacing: 0.1, nowrap: true, color: c('muted-foreground'), textAlign: 'end' } } as never })
  return { hit, itemRow, shortcut, text }
}
