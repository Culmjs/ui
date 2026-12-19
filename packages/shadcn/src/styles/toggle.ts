import type { Color } from '@culmjs/core'
import { c, TRANSPARENT } from '../palette.ts'
import type { Decl } from '../blocks/style.ts'
import type { StyleName } from './index.ts'

// shadcn.toggle: the numbers and colours of each style. new-york is new-york-v4 toggle.tsx at c666d3cf; nova and rhea are bases/base/ui/toggle.tsx with registry/styles/style-<style>.css (.cn-toggle*).
// Every number is one of the style's Tailwind classes: h-9 is 36, px-2 is 8, h-8 is 32, rounded-md is 8, rounded-lg is 10, rounded-2xl is 18.

export const TOGGLE_VARIANTS = ['default', 'outline'] as const
export type ToggleVariant = (typeof TOGGLE_VARIANTS)[number]
// icon, icon-sm and icon-lg are Culm's: shadcn's icon-only toggle is the same three sizes with no text, and a node cannot tell that its text is empty (the padding that makes room for a leading icon, `has`, stays), so the icon-only form is a size of its own.
export const TOGGLE_SIZES = ['default', 'sm', 'lg', 'icon', 'icon-sm', 'icon-lg'] as const
export type ToggleSize = (typeof TOGGLE_SIZES)[number]
/** The text size an icon size is drawn at: `icon-sm` is the `sm` numbers with no text. */
export const baseSize = (s: ToggleSize): 'default' | 'sm' | 'lg' => (s === 'icon' ? 'default' : s === 'icon-sm' ? 'sm' : s === 'icon-lg' ? 'lg' : s)
export const isIconSize = (s: ToggleSize) => s.startsWith('icon')

export type ToggleSizeValues = {
  /** h-9, h-8, h-10 */
  h: number
  /** min-w-9: the width of an icon-only toggle */
  minW: number
  /** px-2, px-1.5, px-2.5 */
  px: number
  font: number
  line: number
  /** the svg: size-4 (16), nova's sm size-3.5 (14) */
  icon: number
  /** a corner of this size (nova's sm), else the style's */
  radius?: number
}
export type ToggleVariantValues = {
  /** bg-transparent; the outline's border and shadow */
  base: Decl
  hover: Decl
  /** `data-[state=on]` (new-york), `aria-pressed` (nova, rhea): the pressed look */
  on: Decl
  focus: Decl
}
export type ToggleValues = {
  /** rounded-md (8), rounded-lg (10), rounded-2xl (18) */
  radius: number
  /** gap-2 (8), gap-1 (4) */
  gap: number
  /** new-york `transition-[color,box-shadow]` is `all` (core's `colour` has no box-shadow); nova `transition-all` is `all`; rhea `transition-colors` is `colour` */
  transition: { what: 'all' | 'colour'; ms: number }
  sizes: Record<'default' | 'sm' | 'lg', ToggleSizeValues>
  variants: Record<ToggleVariant, ToggleVariantValues>
}

// focus-visible:ring-[3px] focus-visible:ring-ring/50: a 3 px shadow layer, after the xs shadow where there is one
const ring = (color: Color) => ({ x: 0, y: 0, blur: 0, spread: 3, color })
const xs = { style: 'shadcn-shadow-xs' }
const none = 'none' as const

const newYork: ToggleValues = {
  radius: 8,
  gap: 8,
  transition: { what: 'all', ms: 150 },
  sizes: {
    default: { h: 36, minW: 36, px: 8, font: 14, line: 20, icon: 16 },
    sm: { h: 32, minW: 32, px: 6, font: 14, line: 20, icon: 16 },
    lg: { h: 40, minW: 40, px: 10, font: 14, line: 20, icon: 16 },
  },
  variants: {
    default: {
      base: { bg: TRANSPARENT },
      hover: { bg: c('muted'), color: c('muted-foreground') },
      on: { bg: c('accent'), color: c('accent-foreground') },
      focus: { outline: none, shadow: [ring(c('ring-50'))] },
    },
    outline: {
      base: { bg: TRANSPARENT, border: { width: 1, color: c('input') }, shadow: xs },
      hover: { bg: c('accent'), color: c('accent-foreground') },
      on: { bg: c('accent'), color: c('accent-foreground') },
      focus: { outline: none, borderColor: c('ring'), shadow: [ring(c('ring-50')), xs] },
    },
  },
}

// nova and rhea (.cn-toggle): hover:text-foreground aria-pressed:bg-muted, gap-1, a muted fill on hover and pressed; the outline has `border-input border bg-transparent` and no shadow.
const inset = (radius: number, ringColor: Color, transition: ToggleValues['transition'], sizes: ToggleValues['sizes']): ToggleValues => ({
  radius,
  gap: 4,
  transition,
  sizes,
  variants: {
    default: {
      base: { bg: TRANSPARENT },
      hover: { bg: c('muted') },
      on: { bg: c('muted') },
      focus: { outline: none, shadow: [ring(ringColor)] },
    },
    outline: {
      base: { bg: TRANSPARENT, border: { width: 1, color: c('input') } },
      hover: { bg: c('muted') },
      on: { bg: c('muted') },
      focus: { outline: none, borderColor: c('ring'), shadow: [ring(ringColor)] },
    },
  },
})

// nova: h-8 / h-7 / h-9 with px-2.5; sm is text-[0.8rem] (12.8 over the page's 1.5), size-3.5 icons and rounded-[min(var(--radius-md),12px)] (8)
const nova = inset(10, c('ring-50'), { what: 'all', ms: 150 }, {
  default: { h: 32, minW: 32, px: 10, font: 14, line: 20, icon: 16 },
  sm: { h: 28, minW: 28, px: 10, font: 12.8, line: 19.2, icon: 14, radius: 8 },
  lg: { h: 36, minW: 36, px: 10, font: 14, line: 20, icon: 16 },
})
// rhea: rounded-2xl, ring-ring/30, transition-colors; the sizes are h-8 / h-7 / h-9 with px-2.5 and text-sm throughout
const rhea = inset(18, c('ring-30'), { what: 'colour', ms: 150 }, {
  default: { h: 32, minW: 32, px: 10, font: 14, line: 20, icon: 16 },
  sm: { h: 28, minW: 28, px: 10, font: 14, line: 20, icon: 16 },
  lg: { h: 36, minW: 36, px: 10, font: 14, line: 20, icon: 16 },
})

export const toggleValues: Record<StyleName, ToggleValues> = { 'new-york': newYork, nova, rhea }
