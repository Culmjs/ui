import type { StyleName } from './index.ts'

// shadcn.table: the numbers of each style. new-york is new-york-v4 table.tsx at c666d3cf: `w-full caption-bottom text-sm`; TableHead `h-10 px-2 font-medium`; TableCell `p-2`; TableRow `border-b transition-colors hover:bg-muted/50`;
// TableCaption `mt-4 text-sm`. Tailwind's text-sm is 14 over 20.
export type TableValues = {
  /** text-sm */
  font: number
  line: number
  /** TableHead h-10 */
  headHeight: number
  /** TableHead px-2 */
  headPx: number
  /** TableCell p-2 */
  cellPad: number
  /** TableHead and the first TableCell: font-medium */
  weight: number
  /** TableCaption mt-4 */
  captionGap: number
  /** TableRow transition-colors: Tailwind's default 150 ms */
  rowMs: number
}

const newYork: TableValues = { font: 14, line: 20, headHeight: 40, headPx: 8, cellPad: 8, weight: 500, captionGap: 16, rowMs: 150 }
// nova and rhea: .cn-table, .cn-table-row, .cn-table-head, .cn-table-cell and .cn-table-caption are the same classes as new-york's (read in style-nova.css and style-rhea.css); the one difference left out is the checkbox: New York's head and cell carry `[&>[role=checkbox]]:translate-y-[2px]`, Nova's and Rhea's do not (and Aria adds `[&:has([data-slot=checkbox])]:pr-0`). No kit table look holds a checkbox, so no pixel changes: a data-table lane must not inherit `{ ...newYork }` blindly. Every row, in all three styles, also carries `has-aria-expanded:bg-muted/50`
// (a row that holds an open trigger takes the hover fill): core's `has` is a compile-time match on a direct child's or sibling's kind, not a runtime descendant state, gap table-row-expanded.
export const tableValues: Record<StyleName, TableValues> = { 'new-york': newYork, nova: { ...newYork }, rhea: { ...newYork } }
