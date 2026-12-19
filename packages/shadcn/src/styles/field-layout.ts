import type { StyleName } from './index.ts'

// shadcn.field-layout: the gaps of the Field's containers in each style. new-york is new-york-v4 field.tsx at c666d3cf; nova and rhea are bases/base/ui/field.tsx with registry/styles/style-<style>.css (.cn-field-set, -legend, -group, -field, -content).
// Every number is one of the style's Tailwind classes (gap-6 is 24, gap-7 28, gap-5 20, gap-4 16, gap-3 12, gap-2 8, gap-1.5 6, gap-1 4, gap-0.5 2, mb-3 12, mb-1.5 6).

export type FieldLayoutValues = {
  /** FieldSet's gap between its legend, description and group */
  set: number
  /** FieldLegend's bottom margin (mb-3, mb-1.5) */
  legendMb: number
  /** FieldGroup's gap between its fields */
  group: number
  /** FieldContent's gap between its title and description */
  content: number
  /** Field's gap: between its label and control, and between a horizontal Field's content and button */
  field: number
}

const newYork: FieldLayoutValues = { set: 24, legendMb: 12, group: 28, content: 6, field: 12 }
// nova: .cn-field-set gap-4, .cn-field-legend mb-1.5, .cn-field-group gap-5, .cn-field gap-2, .cn-field-content gap-0.5
const nova: FieldLayoutValues = { set: 16, legendMb: 6, group: 20, content: 2, field: 8 }
// rhea: .cn-field-set gap-6, .cn-field-legend mb-3, .cn-field-group gap-6, .cn-field gap-3, .cn-field-content gap-1
const rhea: FieldLayoutValues = { set: 24, legendMb: 12, group: 24, content: 4, field: 12 }

export const fieldLayoutValues: Record<StyleName, FieldLayoutValues> = { 'new-york': newYork, nova, rhea }
