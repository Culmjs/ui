import type { StyleName } from './index.ts'

// shadcn.menubar: the numbers of each style. new-york is new-york-v4 menubar.tsx at c666d3cf; nova is radix menubar.tsx with style-nova.css, rhea is base menubar.tsx (the dropdown menu's parts) with style-rhea.css. The pages are packages/base/gate/reference/shadcn[-style]/menubar.html and menubar-open.html.
// Radius names: this theme's --radius is 0.625rem (10 px): sm 6, md 8, lg 10, xl 14, 2xl 18.
export type MenubarValues = {
  root: {
    /** h-9 (36) or h-8 (32): the border box */
    h: number
    gap: number
    radius: number
    /** p-1 (4) or p-[3px] */
    padding: number
    /** `bg-background` on new-york's bar only */
    bg: boolean
    /** shadow-xs on new-york's bar only */
    shadow: boolean
  }
  trigger: {
    px: number
    py: number
    radius: number
    /** the open look: new-york `bg-accent`, nova and rhea `bg-muted` (aria-expanded) */
    open: 'accent' | 'muted'
    /** hover:bg-muted (nova and rhea): new-york has no hover look */
    hover: boolean
  }
  content: {
    minW: number
    radius: number
    /** new-york draws a 1 px `border`; nova and rhea a 1 px ring (`ring-1 ring-foreground/10`, /5 in rhea's light scheme) that is no layout */
    edge: 'border' | 'ring'
    /** ring alpha in the light and dark schemes */
    ring: { light: number; dark: number }
    /** shadow-md (new-york and nova) or shadow-lg (rhea) */
    shadow: 'md' | 'lg'
    /** `bg-popover/70` under `cn-menu-translucent` (nova and rhea), whole in new-york */
    alpha: number
    /** the open animation: new-york fades, zooms from 95% and slides 8 px in 150 ms; nova and rhea set `animate-none!`, so none */
    opens: boolean
  }
  /** `highlight`: the item under the pointer: new-york `focus:bg-accent`; nova and rhea's translucent content sets `bg-foreground/10` over it */
  item: { px: number; py: number; gap: number; radius: number; minH: number; highlight: { style: 'accent' | 'foreground'; alpha: number } }
  /** the separator's colour: new-york `bg-border`; nova and rhea override it with `bg-foreground/5` */
  separator: { style: 'border' | 'foreground'; alpha: number }
}

const newYork: MenubarValues = {
  root: { h: 36, gap: 4, radius: 8, padding: 4, bg: true, shadow: true },
  trigger: { px: 8, py: 4, radius: 6, open: 'accent', hover: false },
  content: { minW: 192, radius: 8, edge: 'border', ring: { light: 0, dark: 0 }, shadow: 'md', alpha: 1, opens: true },
  item: { px: 8, py: 6, gap: 8, radius: 6, minH: 0, highlight: { style: 'accent', alpha: 1 } },
  separator: { style: 'border', alpha: 1 },
}
const nova: MenubarValues = {
  root: { h: 32, gap: 2, radius: 10, padding: 3, bg: false, shadow: false },
  trigger: { px: 6, py: 2, radius: 6, open: 'muted', hover: true },
  content: { minW: 144, radius: 10, edge: 'ring', ring: { light: 0.1, dark: 0.1 }, shadow: 'md', alpha: 0.7, opens: false },
  item: { px: 6, py: 4, gap: 6, radius: 8, minH: 0, highlight: { style: 'foreground', alpha: 0.1 } },
  separator: { style: 'foreground', alpha: 0.05 },
}
const rhea: MenubarValues = {
  root: { h: 32, gap: 0, radius: 18, padding: 3, bg: false, shadow: false },
  trigger: { px: 6, py: 2, radius: 18, open: 'muted', hover: true },
  content: { minW: 144, radius: 18, edge: 'ring', ring: { light: 0.05, dark: 0.1 }, shadow: 'lg', alpha: 0.7, opens: false },
  item: { px: 8, py: 6, gap: 8, radius: 14, minH: 28, highlight: { style: 'foreground', alpha: 0.1 } },
  separator: { style: 'foreground', alpha: 0.05 },
}

export const menubarValues: Record<StyleName, MenubarValues> = { 'new-york': newYork, nova, rhea }
