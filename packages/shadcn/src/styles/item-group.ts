import type { StyleName } from './index.ts'

// shadcn.item-group: the numbers of each style. new-york is new-york-v4 item.tsx at c666d3cf (`flex flex-col`, a bare 1 px separator); nova and rhea are registry/styles/style-<name>.css:
// `.cn-item-group gap-4 has-data-[size=sm]:gap-2.5` and `.cn-item-separator my-2` (both styles agree).
export type ItemGroupValues = {
  /** the gap between the items: 16 (gap-4), 10 (gap-2.5) once any item is size sm; undefined: none (new-york) */
  gap?: { default: number; sm: number; xs?: number }
  /** the separator's vertical margin (my-2 is 8); 0: none */
  separatorMargin: number
}

export const itemGroupValues: Record<StyleName, ItemGroupValues> = {
  'new-york': { separatorMargin: 0 },
  nova: { gap: { default: 16, sm: 10, xs: 8 }, separatorMargin: 8 },
  rhea: { gap: { default: 16, sm: 10, xs: 8 }, separatorMargin: 8 },
}
