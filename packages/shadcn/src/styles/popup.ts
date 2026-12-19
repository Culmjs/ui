import type { StyleName } from './index.ts'

// The box of a floating panel in each style, shared by shadcn.popover, shadcn.hover-card and shadcn.dropdown-menu (their content classes in new-york-v4 and in style-nova.css and style-rhea.css at c666d3cf).
// Every number is one of Tailwind's classes, with --radius at 0.625rem: rounded-md 8, rounded-lg 10, rounded-xl 14, rounded-2xl 18, rounded-3xl 22.

/** How the edge is drawn: new-york's is a 1 px border with the shadow; nova and rhea draw `ring-1` (a 1 px ring in `card-ring`, which is ring-foreground/10, and in rhea /5 with /10 in dark: the card's ring) with the shadow. */
export type PanelEdge = 'border' | 'ring'
/** Tailwind's two shadows a panel uses. Both are palette shadows (`shadcn-shadow-md`, `shadcn-shadow-lg`): the colours spec allows no literal colour in a block. */
export type PanelShadow = 'md' | 'lg'
export type PanelValues = { radius: number; edge: PanelEdge; shadow: PanelShadow; /** the opening's length: tw-animate-css's default 150 ms, `duration-100` in nova and rhea */ ms: number }

export const panelValues: Record<StyleName, PanelValues> = {
  'new-york': { radius: 8, edge: 'border', shadow: 'md', ms: 150 },
  nova: { radius: 10, edge: 'ring', shadow: 'md', ms: 100 },
  rhea: { radius: 22, edge: 'ring', shadow: 'lg', ms: 100 },
}
