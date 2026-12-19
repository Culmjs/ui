import type { StyleName } from './index.ts'

// shadcn.drawer: the numbers of each style. new-york is new-york-v4 drawer.tsx (vaul) at c666d3cf; nova is radix drawer.tsx with style-nova.css (vaul again); rhea is base drawer.tsx (Base UI) with style-rhea.css. Every number is one of the classes of the pages in packages/base/gate/reference/shadcn[-style]/drawer-open.html.
export type DrawerValues = {
  /** bg-background (new-york) or bg-popover */
  fill: 'background' | 'popover'
  /** the overlay: bg-black/50, /10, /30, as the dialog layer's `::backdrop` */
  overlay: `#${string}`
  /** the slide's length in ms: vaul's .5 s, Base UI's duration-450 */
  ms: number
  /** rounded-t-lg (10), rounded-t-xl (14), rounded-[min(4xl,24px)] (24) */
  radius: number
  /** `edge`: only the corners at the open edge (rounded-t-*, border-t); `all`: the card floats (rhea) */
  shape: 'edge' | 'all'
  /** the margin round the card (`--drawer-inset`, 8 px in rhea): it is a transparent layer with this padding round the card, because a pinned dialog's margin is core's 0 */
  inset: number
  /** the card's own border colour in light and dark (rhea: `border-popover dark:border-border`) */
  border: { light: 'border' | 'popover'; dark: 'border' }
  /** shadow-xl on rhea's card */
  shadow: boolean
  /** the text size of the content: 16 where the content sets none (new-york), `text-sm` 14 */
  size: number
  /** the line height the unit's `text-[0.70rem]` inherits as a ratio: 1.5 from the page, text-sm's 20/14 from the content in nova and rhea */
  unitLine: number
  /** vaul's handle: `h-2` (8) in new-york, `h-1` (4) in nova; rhea's drawer has none unless `showSwipeHandle` */
  handle: { h: number } | null
  /** the header's gap from 768 px (`md:gap-1.5`) and below it (`gap-0.5`) */
  headerGap: { wide: number; narrow: number }
  /** padding of the header and the footer: p-4, pb-0 and pt-0 where the style says */
  headerPad: [number, number, number, number]
  footerPad: [number, number, number, number]
  /** the title's `font-semibold` (600) or `font-medium` (500) */
  titleWeight: number
}

const newYork: DrawerValues = {
  fill: 'background',
  overlay: '#00000080',
  ms: 500,
  radius: 10,
  shape: 'edge',
  inset: 0,
  border: { light: 'border', dark: 'border' },
  shadow: false,
  size: 16,
  unitLine: 1.5,
  handle: { h: 8 },
  headerGap: { wide: 6, narrow: 2 },
  headerPad: [16, 16, 16, 16],
  footerPad: [16, 16, 16, 16],
  titleWeight: 600,
}
// nova: bg-popover, rounded-t-xl, text-sm, h-1 handle, gap-0.5 at every width, title font-medium, overlay bg-black/10 (and a blur the dialog layer cannot draw: gap drawer-overlay-blur)
const nova: DrawerValues = {
  ...newYork,
  fill: 'popover',
  overlay: '#0000001a',
  radius: 14,
  size: 14,
  unitLine: 20 / 14,
  handle: { h: 4 },
  headerGap: { wide: 2, narrow: 2 },
  titleWeight: 500,
}
// rhea (Base UI): a floating card, 8 px in from the edges, rounded 24, a border that is the fill in light and `border` in dark, shadow-xl; header p-4 pb-0, footer p-4 pt-0, md:gap-1.5; overlay bg-black/30
const rhea: DrawerValues = {
  ...nova,
  overlay: '#0000004d',
  ms: 450,
  radius: 24,
  shape: 'all',
  inset: 8,
  border: { light: 'popover', dark: 'border' },
  shadow: true,
  handle: null,
  headerGap: { wide: 6, narrow: 2 },
  headerPad: [16, 16, 0, 16],
  footerPad: [0, 16, 16, 16],
}

export const drawerValues: Record<StyleName, DrawerValues> = { 'new-york': newYork, nova, rhea }
