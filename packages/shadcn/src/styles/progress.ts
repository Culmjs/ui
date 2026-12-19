import type { Color } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from './index.ts'

// shadcn.progress: the numbers of each style. new-york is new-york-v4 progress.tsx at c666d3cf (h-2 is 8, rounded-full, bg-primary/20); nova and rhea are bases/base/ui/progress.tsx with registry/styles/style-<style>.css (.cn-progress-track, -label, -value).
// Every number is one of the style's Tailwind classes: h-1 is 4, h-2 is 8, rounded-2xl is 18 (a pill at 8 px: the browser clamps it), gap-3 is 12.
export type ProgressValues = {
  /** the track's height (h-2, h-1) and its fill, which is as tall */
  height: number
  radius: number
  /** the track: new-york `bg-primary/20`, nova and rhea `bg-muted` (the fill is `bg-primary` in all three) */
  track: Color
  /** the labelled look: the gap between the head and the bar (Base's root is `flex flex-wrap gap-3`; new-york's static look is the kit's own), and the label and the value */
  gap: number
  /** Base's label and value stay on one line on a phone (`flex-wrap` wraps only the track); a core row folds to a column unless its phone layer says row. New York's static look folds (the kit's own). */
  headStaysRow?: boolean
  label: { color: Color; weight?: number }
  value: { color: Color }
}

const newYork: ProgressValues = { height: 8, radius: 999, track: c('primary-20'), gap: 8, label: { color: c('muted-foreground') }, value: { color: c('foreground') } }
// nova: .cn-progress-track `bg-muted h-1 rounded-full`; .cn-progress-label `text-sm font-medium`; .cn-progress-value `text-muted-foreground ml-auto text-sm tabular-nums`.
const nova: ProgressValues = { height: 4, radius: 999, track: c('muted'), gap: 12, headStaysRow: true, label: { color: c('foreground'), weight: 500 }, value: { color: c('muted-foreground') } }
// rhea: the same with `h-2 rounded-2xl`.
const rhea: ProgressValues = { ...nova, height: 8, radius: 18 }

export const progressValues: Record<StyleName, ProgressValues> = { 'new-york': newYork, nova, rhea }
