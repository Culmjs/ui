import type { StyleName } from './index.ts'

// shadcn.field-separator: the numbers of each style. new-york is new-york-v4 field.tsx at c666d3cf: FieldSeparator `relative -my-2 h-5 text-sm`, its content `relative mx-auto block w-fit bg-background px-2 text-muted-foreground`.
export type FieldSeparatorValues = {
  /** h-5 */
  height: number
  /** -my-2: pulls 8 px off each neighbour's gap */
  pull: number
  /** the content's px-2 */
  contentPx: number
  /** text-sm */
  font: number
  line: number
}

const newYork: FieldSeparatorValues = { height: 20, pull: 8, contentPx: 8, font: 14, line: 20 }
// nova and rhea: `.cn-field-separator` is `-my-2 h-5 text-sm group-data-[variant=outline]/field-group:-mb-2` and `.cn-field-separator-content` is `text-muted-foreground px-2`: new-york's numbers.
// (the outline field group is a FieldGroup variant of field-layout, not drawn)
export const fieldSeparatorValues: Record<StyleName, FieldSeparatorValues> = { 'new-york': newYork, nova: { ...newYork }, rhea: { ...newYork } }
