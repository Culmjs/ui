import type { Color, Node } from '@culmjs/core'
import { px } from './chart-parts.ts'
import type { menuItemParts } from './menu-item.ts'

// What shadcn.select and the charts' Select (chart-select.ts) share: the row of one choice in the list.

/** The check of a row, `end` px from its end, shown while its `when` holds. */
export const checkIcon = (id: string, top: number, shownWhile?: { state: string; is: string }, color?: Color, end = 8): Node => ({
  id,
  kind: 'icon',
  name: 'Chosen',
  slot: {},
  props: { name: 'check' },
  style: { base: { ...(shownWhile ? { hidden: true } : {}), position: 'absolute', z: 2, inset: { right: px(end), top: px(top) }, size: 16, width: px(16), ...(color ? { color } : {}) }, ...(shownWhile ? { when: [{ ...shownWhile, decl: { hidden: false } }] } : {}) },
}) as Node

/** A menu row that sets the state (each of `set`) and closes the list `popover`; `marks` (a swatch, the check) lie under the row's button. */
export function optionRow({ hit, itemRow }: ReturnType<typeof menuItemParts>, o: { id: string; hitId: string; label: string; popover: string; left: number; disabled?: boolean; set: { set: string; to: string }[]; marks: Node[] }): Node {
  return itemRow(o.id, o.label, o.disabled, [...o.marks, hit(o.hitId, o.label, { command: 'hide-popover', opens: o.popover }, [0, 32, 0, o.left], o.disabled, o.set.map((s) => ({ on: 'click' as const, do: s })))])
}
