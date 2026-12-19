import type { StyleName } from './index.ts'

// shadcn.navigation-menu: the numbers of each style. new-york is new-york-v4 navigation-menu.tsx at c666d3cf; nova is radix navigation-menu.tsx with style-nova.css, rhea is base navigation-menu.tsx with style-rhea.css. The pages are packages/base/gate/reference/shadcn[-style]/navigation-menu.html and navigation-menu-open.html.
// This theme's --radius is 0.625rem (10 px): sm 6, md 8, lg 10, xl 14, 2xl 18, 3xl 22.
export type NavigationMenuValues = {
  list: { gap: number }
  trigger: {
    px: number
    py: number
    radius: number
    /** `bg-background` on new-york's trigger and link, none on nova's and rhea's */
    bg: boolean
    /** the hover fill (and, in new-york, text colour) and the open fill: new-york accent and accent/50, nova and rhea muted and muted/50 */
    tone: 'accent' | 'muted'
  }
  panel: {
    /** margin above the panel: new-york and nova `mt-1.5` under the root, rhea's sideOffset 8 from the trigger */
    gap: number
    radius: number
    /** padding of the content: nova `p-1`, rhea `p-1.5`; new-york `p-2 pr-2.5` is drawn as 8 8 6 8, because Radix sizes the viewport to the content's box (402 x 175.75) and its border takes 2 px of each, so the content's last 2 px (the end of `pr-2.5` and of the bottom padding) are clipped (overflow hidden) */
    pad: [number, number, number, number]
    edge: 'border' | 'ring'
    ring: { light: number; dark: number }
    shadow: 'sm' | 'lg'
    /** how long the panel takes to open and its curve: new-york animate-in 150 ms, nova duration-100, rhea 350 ms on cubic-bezier(.22,1,.36,1) */
    ms: number
    /** rhea's popup also fades (opacity-0 to 1); new-york and nova zoom only */
    fade: boolean
    from: number
  }
  link: { radius: number; pad: number; gap: number; titleLine: number; textLine: number }
}

const newYork: NavigationMenuValues = {
  list: { gap: 4 },
  trigger: { px: 16, py: 8, radius: 8, bg: true, tone: 'accent' },
  panel: { gap: 6, radius: 8, pad: [8, 8, 6, 8], edge: 'border', ring: { light: 0, dark: 0 }, shadow: 'sm', ms: 150, fade: false, from: 0.9 },
  link: { radius: 6, pad: 8, gap: 4, titleLine: 14, textLine: 19.25 },
}
const nova: NavigationMenuValues = {
  list: { gap: 0 },
  trigger: { px: 10, py: 6, radius: 10, bg: false, tone: 'muted' },
  panel: { gap: 6, radius: 10, pad: [4, 4, 4, 4], edge: 'ring', ring: { light: 0.1, dark: 0.1 }, shadow: 'sm', ms: 100, fade: false, from: 0.9 },
  link: { radius: 8, pad: 8, gap: 4, titleLine: 14, textLine: 20 },
}
const rhea: NavigationMenuValues = {
  list: { gap: 0 },
  trigger: { px: 10, py: 6, radius: 18, bg: false, tone: 'muted' },
  panel: { gap: 8, radius: 22, pad: [6, 6, 6, 6], edge: 'ring', ring: { light: 0.05, dark: 0.1 }, shadow: 'lg', ms: 350, fade: true, from: 0.9 },
  link: { radius: 14, pad: 8, gap: 4, titleLine: 14, textLine: 20 },
}

export const navigationMenuValues: Record<StyleName, NavigationMenuValues> = { 'new-york': newYork, nova, rhea }
