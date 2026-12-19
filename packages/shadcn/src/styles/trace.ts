import type { Color } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from './index.ts'

// shadcn.trace: the numbers of each style. shadcn has no new-york-v4 source for Trace (it exists only as `.cn-trace*` classes in the style sheets): new-york is a copy of rhea, the style the docs show it in (plan/cells.json), and is not compared with anything (no new-york source, retier.md decision 1).
// nova and rhea are bases/base/ui/trace.tsx with registry/styles/style-<style>.css (.cn-trace*). Every number is one of the style's Tailwind classes: gap-2 is 8, gap-1 is 4, text-sm is 14 over 20, size-4 is 16,
// rounded-md is 8 and rounded-lg is 10, mt-2 is 8, mb-1 is 4, ml-[calc(--spacing(2)-1px)] is 7, pl-4 is 16, pr-1 is 4, leading-relaxed is 1.625.
export type TraceValues = {
  /** `.cn-trace` gap-2: between the rows of one Trace */
  gap: number
  /** `.cn-trace-line` gap-2 */
  lineGap: number
  /** `.cn-trace-collapsible-trigger` gap-1: between the line and its chevron */
  triggerGap: number
  /** the trigger's corner: nova rounded-md, rhea rounded-lg */
  radius: number
  /** `focus-visible:ring-3 ring-ring/50` (nova) or `/30` (rhea) */
  ring: Color
  /** `.cn-trace-collapsible-content-inner` */
  inner: { top: number; bottom: number; left: number; padLeft: number; padRight: number; leading: number }
  /** `.cn-trace-collapsible-content` duration-200 */
  slideMs: number
}

const rhea: TraceValues = {
  gap: 8,
  lineGap: 8,
  triggerGap: 4,
  radius: 10,
  ring: { style: 'shadcn-ring', alpha: 0.3 },
  inner: { top: 8, bottom: 4, left: 7, padLeft: 16, padRight: 4, leading: 1.625 },
  slideMs: 200,
}
const nova: TraceValues = { ...rhea, radius: 8, ring: c('ring-50') }
const newYork: TraceValues = { ...rhea }

export const traceValues: Record<StyleName, TraceValues> = { 'new-york': newYork, nova, rhea }
