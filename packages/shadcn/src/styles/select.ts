import type { StyleName } from './index.ts'

// shadcn.select: new-york is new-york-v4 select.tsx at c666d3cf (trigger `h-9 sm:h-8 rounded-md border px-3 gap-2 shadow-xs`; content `rounded-md border shadow-md`, viewport `p-1`; label `px-2 py-1.5 text-xs`; item `rounded-sm py-1.5 pr-8 pl-2`).
// nova and rhea are bases/base/ui/select.tsx with style-<style>.css .cn-select-*: the groups hold the `p-1`; rhea's item is `min-h-7 py-1.5`, 32 px. The live nova page agrees (2026-12-28: trigger 32 and 28, label 24, item 28, separator 9).
export type SelectValues = {
  trigger: { transition: { what: 'all' | 'colour'; ms: number }; h: number; sm: number; radius: number; smRadius: number; left: number; right: number; gap: number; filled: boolean; xs: boolean; darkHover: boolean; ring: 'ring-50' | 'ring-30' }
  /** `pad`: the list's own padding (new-york's viewport) and each group's (nova, rhea); `border`: the list's 1 px border, where the others draw a ring */
  list: { radius: number; border: 0 | 1; shadow: 'md' | 'lg'; pad: number; groupPad: number }
  label: { px: number; h: number; py: number }
  item: { h: number; gap: number; left: number; py: number; radius: number }
  /** the list's left edge against the trigger's when it lies over it: the chosen item's words are over the trigger's */
  nudge: number
}

export const selectValues: Record<StyleName, SelectValues> = {
  'new-york': { trigger: { transition: { what: 'all', ms: 150 }, h: 36, sm: 32, radius: 8, smRadius: 8, left: 12, right: 12, gap: 8, filled: false, xs: true, darkHover: true, ring: 'ring-50' }, list: { radius: 8, border: 1, shadow: 'md', pad: 4, groupPad: 0 }, label: { px: 8, h: 28, py: 6 }, item: { h: 32, gap: 8, left: 8, py: 6, radius: 6 }, nudge: 0 },
  nova: { trigger: { transition: { what: 'colour', ms: 150 }, h: 32, sm: 28, radius: 10, smRadius: 8, left: 10, right: 8, gap: 6, filled: false, xs: false, darkHover: true, ring: 'ring-50' }, list: { radius: 10, border: 0, shadow: 'md', pad: 0, groupPad: 4 }, label: { px: 6, h: 24, py: 4 }, item: { h: 28, gap: 6, left: 6, py: 4, radius: 8 }, nudge: 1 },
  rhea: { trigger: { transition: { what: 'all', ms: 200 }, h: 32, sm: 28, radius: 18, smRadius: 18, left: 12, right: 12, gap: 6, filled: true, xs: false, darkHover: false, ring: 'ring-30' }, list: { radius: 18, border: 0, shadow: 'lg', pad: 0, groupPad: 4 }, label: { px: 8, h: 24, py: 4 }, item: { h: 32, gap: 8, left: 8, py: 6, radius: 14 }, nudge: 1 },
}
