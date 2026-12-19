import type { StyleName } from './index.ts'

// shadcn.marker: the numbers of each style. new-york is new-york-v4 marker.tsx at c666d3cf; nova and rhea are bases/base/ui/marker.tsx with .cn-marker, -variant-separator, -variant-border, -icon and -content, which carry the same classes
// (the style-cost report counts 0 changed tokens in both): min-h-4 is 16, gap-2 is 8, text-sm is 14 over 20, size-4 is 16, pb-2 is 8, mr-1 and ml-1 are 4, underline-offset-3 is 3.
export type MarkerValues = {
  minHeight: number
  gap: number
  font: number
  line: number
  /** the icon's size-4 */
  icon: number
  /** the border variant's pb-2 */
  borderPad: number
  /** the separator variant's mr-1 and ml-1: the line's side next to the label */
  linePad: number
  underlineOffset: number
}

const newYork: MarkerValues = { minHeight: 16, gap: 8, font: 14, line: 20, icon: 16, borderPad: 8, linePad: 4, underlineOffset: 3 }

export const markerValues: Record<StyleName, MarkerValues> = { 'new-york': newYork, nova: { ...newYork }, rhea: { ...newYork } }
