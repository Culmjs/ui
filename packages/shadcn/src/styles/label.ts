import type { StyleName } from './index.ts'

// shadcn.label: the numbers of each style. new-york is new-york-v4 label.tsx at c666d3cf: text-sm leading-none font-medium (14 over 14, weight 500).
export type LabelValues = { size: number; lineHeight: number; weight: number }

const newYork: LabelValues = { size: 14, lineHeight: 1, weight: 500 }
// nova and rhea: .cn-label is `gap-2 text-sm leading-none font-medium`, the same classes.
export const labelValues: Record<StyleName, LabelValues> = { 'new-york': newYork, nova: { ...newYork }, rhea: { ...newYork } }
