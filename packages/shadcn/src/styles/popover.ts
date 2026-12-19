import type { StyleName } from './index.ts'
import { panelValues, type PanelValues } from './popup.ts'

// shadcn.popover: the numbers of each style. new-york is new-york-v4 popover.tsx at c666d3cf: `w-72 rounded-md border bg-popover p-4 shadow-md`, the header `flex flex-col gap-1 text-sm`, the title `font-medium`, the description `text-muted-foreground`.
// nova (style-nova.css .cn-popover-content): `flex flex-col gap-2.5 rounded-lg p-2.5 text-sm shadow-md ring-1 duration-100`, header gap-0.5. rhea: `flex flex-col gap-4 rounded-3xl p-4 text-sm shadow-lg ring-1 duration-100`, header gap-1, title `text-base font-medium`.
export type PopoverValues = PanelValues & {
  /** w-72 */
  width: number
  pad: number
  /** the gap between the header and what follows (new-york has none: the content is a block) */
  gap: number
  /** the gap in the header, between the title and the description */
  headGap: number
  /** the title's size and its line (text-sm over 20, text-base over 24) */
  title: { size: number; line: number }
}

export const popoverValues: Record<StyleName, PopoverValues> = {
  'new-york': { ...panelValues['new-york'], width: 288, pad: 16, gap: 0, headGap: 4, title: { size: 14, line: 20 } },
  nova: { ...panelValues.nova, width: 288, pad: 10, gap: 10, headGap: 2, title: { size: 14, line: 20 } },
  rhea: { ...panelValues.rhea, width: 288, pad: 16, gap: 16, headGap: 4, title: { size: 16, line: 24 } },
}
