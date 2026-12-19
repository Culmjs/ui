import type { StyleName } from './index.ts'

// shadcn.tooltip: new-york is new-york-v4 tooltip.tsx at c666d3cf (`rounded-md bg-foreground px-3 py-1.5 text-xs text-background`, sideOffset 0, a 10 px arrow rotated 45 degrees with `rounded-[2px]`).
// nova (style-nova.css .cn-tooltip-content): the same box with sideOffset 4; rhea: `rounded-xl`. The tooltip opens in 150 ms (tw-animate's default), 100 ms (`duration-100`) is not on a tooltip: the classes are `animate-in fade-in-0 zoom-in-95` and tooltip-content has no duration class.
/** `inside`: how far the arrow's centre is inside the bubble's edge on the left and right sides (2 px in new-york, `data-[side=left]:-right-1` makes it 1 px in nova and rhea; top and bottom are 2 px in all); `nudge`: rhea's `data-[side=left]:translate-x-[-1.5px]` (and `right`: 1.5), towards the bubble */
export type TooltipValues = { radius: number; offset: number; ms: number; inside: number; nudge: number; /** `max-w-xs` */ maxWidth: number }

export const tooltipValues: Record<StyleName, TooltipValues> = {
  'new-york': { radius: 8, offset: 0, ms: 150, inside: 2, nudge: 0, maxWidth: 320 },
  nova: { radius: 8, offset: 4, ms: 150, inside: 1, nudge: 0, maxWidth: 320 },
  rhea: { radius: 14, offset: 4, ms: 150, inside: 1, nudge: 1.5, maxWidth: 320 },
}
