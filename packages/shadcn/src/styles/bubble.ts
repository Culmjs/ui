import type { StyleName } from './index.ts'

// shadcn.bubble: the numbers of each style. new-york is new-york-v4 bubble.tsx at c666d3cf (`rounded-xl border px-3 py-2`, focus ring-ring/50); nova is style-nova.css (.cn-bubble*), the same numbers;
// rhea is style-rhea.css: `rounded-3xl px-3 py-2.5` (--radius-3xl, 2.2 x the base radius, 22 px) and `[button,a]:focus-visible:ring-ring/30`. The variants' fills and hovers are the same in every style.

export type BubbleValues = {
  /** the content's corners */
  radius: number
  /** the content's padding above and below (the sides are px-3, 12) */
  padY: number
  /** the palette colour of a link bubble's focus ring (ring-ring/50 or /30) */
  ring: 'ring-50' | 'ring-30'
}

const newYork: BubbleValues = { radius: 14, padY: 8, ring: 'ring-50' }
const nova: BubbleValues = { radius: 14, padY: 8, ring: 'ring-50' }
const rhea: BubbleValues = { radius: 22, padY: 10, ring: 'ring-30' }

export const bubbleValues: Record<StyleName, BubbleValues> = { 'new-york': newYork, nova, rhea }
