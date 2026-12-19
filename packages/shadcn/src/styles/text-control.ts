import type { Color } from '@culmjs/core'
import { c, DESTRUCTIVE_TINT as tint, TRANSPARENT } from '../palette.ts'
import type { StyleName } from './index.ts'

// The text controls (input, textarea, native-select, and the control inside a field): the numbers and colours of each style. new-york is new-york-v4 input.tsx, textarea.tsx and native-select.tsx at c666d3cf;
// nova and rhea are bases/base/ui/<name>.tsx with registry/styles/style-<style>.css (.cn-input, .cn-textarea, .cn-native-select). Every number is one of the style's Tailwind classes.

/** A shadcn colour the palette has no slot for: dark:aria-invalid:border-destructive/50 (destructive in dark is #ff6467; the tint table stops at 40). */
const DESTRUCTIVE_50_DARK = '#ff646780'

export type TextControlValues = {
  /** rounded-md (8), rounded-lg (10), rounded-2xl (18) */
  radius: number
  /** the border at rest: `border-input`, or `border-transparent` where the fill is the edge (rhea) */
  border: Color
  /** the fill: `bg-transparent` over `dark:bg-input/30` (new-york, nova), or `bg-input/50` in both schemes (rhea) */
  fill: { light: Color; dark?: Color }
  /** `shadow-xs` (new-york only) */
  xs: boolean
  /** the focus ring: `ring-ring/50` (`ring-ring/30` in rhea), 3 px (`ring-[3px]`, `ring-3`); the border is `border-ring` in every style */
  ring: Color
  /** where the invalid ring is drawn: only while focused (new-york: `focus-visible:ring-[3px]` carries it), or always (`aria-invalid:ring-3`: nova, rhea) */
  invalidRing: 'focus' | 'rest'
  /** `dark:aria-invalid:border-destructive/50` and `dark:aria-invalid:ring-destructive/40`: written in the dark layer, which core writes after the state layers, so it is exact only where the ring is drawn at rest (a gap in new-york: dark-after-state) */
  invalidDark: boolean
  /** `disabled:bg-input/50 dark:disabled:bg-input/80` on an input and a textarea (nova); a select has none */
  disabledFill?: { light: Color; dark: Color }
  /** the transition: new-york `transition-[color,box-shadow]` and rhea the same with `duration-200` are `all` (core's `colour` has no box-shadow); nova `transition-colors` is `colour`, and its ring appears at once */
  transition: { what: 'all' | 'colour'; ms: number }
  /** h-9 min height 36 and py-1 (input); min-h-16 and py-2 (textarea); h-9 py-2 pr-9 (select, `sm` h-8 py-1); the side padding is px-3 (12) or px-2.5 (10) */
  input: { minHeight: number; px: number; py: number }
  textarea: { minHeight: number; px: number; py: number }
  select: { minHeight: number; pl: number; pr: number; py: number; sm: { minHeight: number; py: number; radius?: number } }
  /** `dark:hover:bg-input/50` on the select (nova) */
  selectDarkHover?: Color
}

const newYork: TextControlValues = {
  radius: 8,
  border: c('input'),
  fill: { light: TRANSPARENT, dark: c('input-30') },
  xs: true,
  ring: c('ring-50'),
  invalidRing: 'focus',
  invalidDark: false,
  transition: { what: 'all', ms: 150 },
  input: { minHeight: 36, px: 12, py: 4 },
  textarea: { minHeight: 64, px: 12, py: 8 },
  select: { minHeight: 36, pl: 12, pr: 36, py: 8, sm: { minHeight: 32, py: 4 } },
}

// nova: h-8 rounded-lg border bg-transparent px-2.5 py-1, dark:bg-input/30, transition-colors, no shadow; focus:border-ring ring-ring/50 ring-3; aria-invalid:ring-3 ring-destructive/20 (dark /40) border-destructive (dark /50); disabled:bg-input/50 (dark /80).
// The textarea is min-h-16 px-2.5 py-2; the select h-8 py-1 pr-8 pl-2.5 with dark:hover:bg-input/50, and data-[size=sm]:h-7 rounded-[min(var(--radius-md),10px)] py-0.5.
const nova: TextControlValues = {
  radius: 10,
  border: c('input'),
  fill: { light: TRANSPARENT, dark: c('input-30') },
  xs: false,
  ring: c('ring-50'),
  invalidRing: 'rest',
  invalidDark: true,
  disabledFill: { light: c('input-50'), dark: c('input-80') },
  transition: { what: 'colour', ms: 150 },
  input: { minHeight: 32, px: 10, py: 4 },
  textarea: { minHeight: 64, px: 10, py: 8 },
  select: { minHeight: 32, pl: 10, pr: 32, py: 4, sm: { minHeight: 28, py: 2, radius: 8 } },
  selectDarkHover: c('input-50'),
}

// rhea: h-8 rounded-2xl border border-transparent bg-input/50 px-2.5 py-1, transition-[color,box-shadow] duration-200; focus:border-ring ring-ring/30 ring-3; the invalid classes are nova's; no disabled fill.
const rhea: TextControlValues = {
  radius: 18,
  border: TRANSPARENT,
  fill: { light: c('input-50') },
  xs: false,
  ring: c('ring-30'),
  invalidRing: 'rest',
  invalidDark: true,
  transition: { what: 'all', ms: 200 },
  input: { minHeight: 32, px: 10, py: 4 },
  textarea: { minHeight: 64, px: 10, py: 8 },
  select: { minHeight: 32, pl: 10, pr: 32, py: 4, sm: { minHeight: 28, py: 4 } },
}

export const textControlValues: Record<StyleName, TextControlValues> = { 'new-york': newYork, nova, rhea }
export { DESTRUCTIVE_50_DARK, tint }
