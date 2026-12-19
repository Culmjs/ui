import { c } from '../palette.ts'
import type { Color } from '@culmjs/core'
import type { StyleName } from './index.ts'

// shadcn.tabs: the numbers of each style. new-york is new-york-v4 tabs.tsx at c666d3cf; nova and rhea are bases/base/ui/tabs.tsx with registry/styles/style-<style>.css (.cn-tabs*).
// Every number is one of the style's Tailwind classes: h-9 is 36, h-8 is 32, p-[3px] is 3, gap-1.5 is 6, px-2 is 8, py-1 is 4, rounded-lg is 10, rounded-md is 8, rounded-2xl is 18.

export type TabsValues = {
  /** gap-2 between the list and the panel */
  gap: number
  list: {
    /** h-9 / h-8: the horizontal list's height; the vertical list is as tall as its tabs (h-fit) */
    h: number
    /** p-[3px]; rhea's vertical list is `group-data-vertical/tabs:p-1` */
    pad: number
    padVertical: number
    /** rounded-lg, rounded-2xl; the line variant is square (`data-[variant=line]:rounded-none`) */
    radius: number
    /** the line variant's gap-1 between its tabs */
    lineGap: number
  }
  tab: {
    /** `h-[calc(100%-1px)]` of the list's inner height: h - 2 pad - 1 */
    gap: number
    /** py and px of the class (the 1 px transparent border is added) */
    py: number
    px: number
    /** rhea's vertical tab: `group-data-vertical/tabs:px-3 py-0.5` */
    pxVertical: number
    radius: number
    font: number
    line: number
    transition: 'all' | 'colour'
    /** the shadow of the active tab in the default variant: `data-active:shadow-sm` (new-york, nova); rhea has none */
    activeShadow: boolean
    /** the border takes a colour in dark (`dark:data-active:border-input`) and on focus (`focus-visible:border-ring`): not in rhea, whose trigger is `border-transparent!` */
    borderColours: boolean
    /** `focus-visible:ring-ring/50` colour; the outline 1 px ring is every style's */
    ring: Color
  }
}

const newYork: TabsValues = {
  gap: 8,
  list: { h: 36, pad: 3, padVertical: 3, radius: 10, lineGap: 4 },
  tab: { gap: 6, py: 4, px: 8, pxVertical: 8, radius: 8, font: 14, line: 20, transition: 'all', activeShadow: true, borderColours: true, ring: c('ring-50') },
}
// nova: .cn-tabs-list h-8 rounded-lg p-[3px]; .cn-tabs-trigger gap-1.5 rounded-md border px-1.5 py-0.5 text-sm font-medium, shadow-sm on the active tab of the default variant only
const nova: TabsValues = {
  gap: 8,
  list: { h: 32, pad: 3, padVertical: 3, radius: 10, lineGap: 4 },
  tab: { gap: 6, py: 2, px: 6, pxVertical: 6, radius: 8, font: 14, line: 20, transition: 'all', activeShadow: true, borderColours: true, ring: c('ring-50') },
}
// rhea: rounded-2xl everywhere, a vertical list has p-1 and its tabs px-3; no shadow rule, so the active tab is flat
const rhea: TabsValues = {
  gap: 8,
  list: { h: 32, pad: 3, padVertical: 4, radius: 18, lineGap: 4 },
  tab: { gap: 6, py: 2, px: 6, pxVertical: 12, radius: 18, font: 14, line: 20, transition: 'all', activeShadow: false, borderColours: false, ring: c('ring-50') },
}

export const tabsValues: Record<StyleName, TabsValues> = { 'new-york': newYork, nova, rhea }
