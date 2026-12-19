import type { Color } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from './index.ts'

// shadcn.questionnaire: the numbers of each style. shadcn has no new-york-v4 source for Questionnaire (bases/base/ui/questionnaire.tsx and `.cn-questionnaire*` in the style sheets only): new-york is a copy of nova, the style the docs show it in (no new-york source, retier.md decision 1)
// (plan/cells.json), and is not compared with anything. Every number is one of the style's Tailwind classes: gap-4 is 16, gap-6 is 24, gap-5 is 20, gap-3 is 12, gap-2.5 is 10, gap-2 is 8, gap-0.5 is 2, gap-1 is 4,
// px-3 is 12, px-4 is 16, py-2.5 is 10, py-3 is 12, rounded-lg is 10, rounded-2xl is 18, size-4 is 16, size-2 is 8, size-3.5 is 14, min-h-11 is 44, sm:min-h-8 is 32.
const primary = (alpha: number): Color => ({ style: 'shadcn-primary', alpha })
const input = (alpha: number): Color => ({ style: 'shadcn-input', alpha })
const muted = (alpha: number): Color => ({ style: 'shadcn-muted', alpha })

export type QuestionnaireValues = {
  /** `.cn-questionnaire` gap: between the progress, the item and the actions */
  gap: number
  /** `.cn-questionnaire-item` gap */
  itemGap: number
  titleWeight: number
  /** leading-snug (nova) or text-base's own 24 px line (rhea) */
  titleLine: number
  /** `.cn-questionnaire-choices` gap */
  choicesGap: number
  choice: {
    radius: number
    px: number
    py: number
    gap: number
    /** `border-input` */
    border: Color
    /** `dark:bg-input/20` (nova only) */
    darkBg?: Color
    hover: Color
    checkedBorder: Color
    checkedBg: Color
    /** a translucent checked fill (rhea's primary/10) stops at the border, so the checked border lies over the row's own border once and not over its own fill too */
    clipChecked?: true
    /** `dark:data-checked:bg-muted` (nova) */
  }
  indicator: {
    radius: number
    /** the unchecked fill: nova none (dark:bg-input/30), rhea bg-input/90 with a transparent border */
    bg?: Color
    darkBg?: Color
    border: Color
    dot: number
    darkDot?: number
  }
  /** `.cn-questionnaire-choice-content` gap */
  contentGap: number
}

const nova: QuestionnaireValues = {
  gap: 16,
  itemGap: 16,
  titleWeight: 500,
  titleLine: 16 * 1.375,
  choicesGap: 8,
  choice: { radius: 10, px: 12, py: 10, gap: 10, border: c('input'), darkBg: input(0.2), hover: muted(0.5), checkedBorder: primary(0.4), checkedBg: c('muted') },
  indicator: { radius: 4, border: c('input'), darkBg: c('input-30'), dot: 8 },
  contentGap: 2,
}
const rhea: QuestionnaireValues = {
  gap: 24,
  itemGap: 20,
  titleWeight: 600,
  titleLine: 24,
  choicesGap: 12,
  choice: { radius: 18, px: 16, py: 12, gap: 12, border: c('input'), hover: input(0.4), checkedBorder: primary(0.4), checkedBg: primary(0.1), clipChecked: true },
  indicator: { radius: 5, bg: input(0.9), border: { style: 'shadcn-input', alpha: 0 }, dot: 8, darkDot: 10 },
  contentGap: 4,
}
export const questionnaireValues: Record<StyleName, QuestionnaireValues> = { 'new-york': { ...nova }, nova, rhea }
