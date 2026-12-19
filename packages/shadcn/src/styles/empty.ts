import type { StyleName } from './index.ts'

// shadcn.empty: the numbers of each style. new-york is new-york-v4 empty.tsx at c666d3cf; nova and rhea are registry/styles/style-<name>.css (.cn-empty*) over bases/base/ui/empty.tsx.
// Every number is one of the Tailwind classes (gap-6 is 24, p-12 is 48, rounded-xl is 14, size-8 is 32).
export type EmptyValues = {
  /** the padding: new-york is `p-6 md:p-12`, which core's layers cannot place (gap empty-md-breakpoint): 48 above the phone layer and 24 on it. nova is `p-6` and rhea `p-12` at every width. */
  pad: number
  phonePad: number
  gap: number
  radius: number
  /** the icon variant's box (size-N), its corner and the svg inside it */
  icon: { box: number; radius: number; svg: number }
  /** the title's size and line height in px (text-lg is 18 over 28, text-sm 14 over 20) */
  title: { size: number; line: number }
  /** EmptyContent's gap (gap-4 is 16, gap-2.5 is 10) */
  contentGap: number
}

const newYork: EmptyValues = { pad: 48, phonePad: 24, gap: 24, radius: 10, icon: { box: 40, radius: 10, svg: 24 }, title: { size: 18, line: 28 }, contentGap: 16 }
// nova: .cn-empty gap-4 rounded-xl p-6; icon media size-8 rounded-lg, svg size-4; title text-sm; content gap-2.5
const nova: EmptyValues = { pad: 24, phonePad: 24, gap: 16, radius: 14, icon: { box: 32, radius: 10, svg: 16 }, title: { size: 14, line: 20 }, contentGap: 10 }
// rhea: .cn-empty gap-4 rounded-3xl p-12 (22 px: --radius-3xl); icon media size-10 rounded-xl, svg size-5; title text-lg; content gap-4
const rhea: EmptyValues = { pad: 48, phonePad: 48, gap: 16, radius: 22, icon: { box: 40, radius: 14, svg: 20 }, title: { size: 18, line: 28 }, contentGap: 16 }

export const emptyValues: Record<StyleName, EmptyValues> = { 'new-york': newYork, nova, rhea }
