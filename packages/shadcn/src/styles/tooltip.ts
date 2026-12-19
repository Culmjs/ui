import type { StyleName } from './index.ts'

// shadcn.tooltip: new-york is new-york-v4 tooltip.tsx at c666d3cf (`rounded-md bg-foreground px-3 py-1.5 text-xs text-background`, sideOffset 0, a 10 px arrow rotated 45 degrees with `rounded-[2px]`).
// nova (style-nova.css .cn-tooltip-content): the same box with sideOffset 4; rhea: `rounded-xl`. The tooltip opens in 150 ms (tw-animate's default), 100 ms (`duration-100`) is not on a tooltip: the classes are `animate-in fade-in-0 zoom-in-95` and tooltip-content has no duration class.
export type TooltipValues = { radius: number; offset: number; ms: number }

export const tooltipValues: Record<StyleName, TooltipValues> = {
  'new-york': { radius: 8, offset: 0, ms: 150 },
  nova: { radius: 8, offset: 4, ms: 150 },
  rhea: { radius: 14, offset: 4, ms: 150 },
}
