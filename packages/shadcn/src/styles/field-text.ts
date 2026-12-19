import type { StyleName } from './index.ts'

// shadcn.field-text: the numbers of each style. new-york is new-york-v4 field.tsx at c666d3cf: FieldLegend `mb-3 font-medium` (variant legend text-base, variant label text-sm), FieldTitle `text-sm leading-snug font-medium`,
// FieldDescription `text-sm leading-normal font-normal text-muted-foreground`, FieldError `text-sm font-normal text-destructive`.
export type FieldTextValues = {
  /** FieldLegend mb-3 (new-york, rhea) or mb-1.5 (nova) */
  legendGap: number
  /** FieldTitle's line height as a multiple of its 14 px: leading-snug, 1.375, in every style (shadcn's site applies `.cn-field-title` as css, where leading-snug beats text-sm's line; a cn() merge would drop it, which the generator does not follow) */
  titleLine: number
  /** FieldDescription right after a legend: `[[data-variant=legend]+&]:-mt-1.5` (-6) in every style */
  afterLegend: number
}

const newYork: FieldTextValues = { legendGap: 12, titleLine: 1.375, afterLegend: -6 }
// nova: `.cn-field-legend` is `mb-1.5 font-medium data-[variant=label]:text-sm data-[variant=legend]:text-base`: 6 px under the legend where new-york has 12. Its title, description and error are new-york's.
// rhea: `.cn-field-legend` is `mb-3 ...`: new-york's. The Base FieldDescription keeps `leading-normal font-normal` in the component, so no style changes it.
export const fieldTextValues: Record<StyleName, FieldTextValues> = { 'new-york': newYork, nova: { ...newYork, legendGap: 6 }, rhea: { ...newYork } }
