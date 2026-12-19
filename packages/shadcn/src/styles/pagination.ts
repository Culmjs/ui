import type { StyleName } from './index.ts'

// shadcn.pagination: the numbers of each style. new-york is new-york-v4 pagination.tsx at c666d3cf; nova and rhea are registry/styles/style-<name>.css (.cn-pagination*) over bases/base/ui/pagination.tsx.
// The links are shadcn.button's (variant ghost, outline when active; size icon, default for Previous and Next), so their size, corners and colours are the style's button table.
export type PaginationValues = {
  /** PaginationContent's gap: gap-1 is 4, gap-0.5 is 2 */
  gap: number
  /** PaginationEllipsis: size-9 (36) or size-8 (32) */
  ellipsis: number
  /** Previous and Next: the padding on the chevron's side and on the word's side, and the gap between them. new-york: `gap-1 px-2.5` under `has-[>svg]:px-3` is 12 and 12 and 4. nova: `pl-1.5!` over px-2.5 is 6 and 10, gap-1.5 is 6. rhea: 6 and 12 (px-3), gap-1.5 */
  edge: { near: number; far: number; gap: number }
  /** the layer the word of Previous and Next hides in (`hidden sm:block`, below 640 px): core's `sm` layer ends at 639 px; new-york keeps the `phone` layer (600 px), gap pagination-sm-breakpoint */
  hideIn: 'phone' | 'sm'
}

const newYork: PaginationValues = { gap: 4, ellipsis: 36, edge: { near: 12, far: 12, gap: 4 }, hideIn: 'phone' }
const nova: PaginationValues = { gap: 2, ellipsis: 32, edge: { near: 6, far: 10, gap: 6 }, hideIn: 'sm' }
const rhea: PaginationValues = { gap: 4, ellipsis: 32, edge: { near: 6, far: 12, gap: 6 }, hideIn: 'sm' }

export const paginationValues: Record<StyleName, PaginationValues> = { 'new-york': newYork, nova, rhea }
