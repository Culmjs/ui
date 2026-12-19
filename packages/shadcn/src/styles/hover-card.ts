import type { StyleName } from './index.ts'
import { panelValues, type PanelValues } from './popup.ts'

// shadcn.hover-card: new-york is new-york-v4 hover-card.tsx at c666d3cf (`w-64 rounded-md border bg-popover p-4 shadow-md`, the docs demo's `w-80` and its text block `space-y-1`).
// nova (style-nova.css .cn-hover-card-content): `w-64 rounded-lg p-2.5 text-sm shadow-md ring-1 duration-100`. rhea: `w-72 rounded-3xl p-4 text-sm shadow-lg ring-1 duration-100`.
export type HoverCardValues = PanelValues & {
  width: number
  pad: number
  /** the gap between the lines of the card (the demo's `space-y-1`) */
  gap: number
}

export const hoverCardValues: Record<StyleName, HoverCardValues> = {
  'new-york': { ...panelValues['new-york'], width: 320, pad: 16, gap: 4 },
  nova: { ...panelValues.nova, width: 256, pad: 10, gap: 4 },
  rhea: { ...panelValues.rhea, width: 288, pad: 16, gap: 4 },
}
