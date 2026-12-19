import type { Color } from '@culmjs/core'
import { c, TRANSPARENT } from '../palette.ts'
import type { StyleName } from './index.ts'

// The tick controls (checkbox, radio group, switch) and the slider: the numbers and colours of each style. new-york is new-york-v4 checkbox.tsx, radio-group.tsx, switch.tsx and slider.tsx at c666d3cf;
// nova and rhea are bases/base/ui/<name>.tsx with registry/styles/style-<style>.css (.cn-checkbox, .cn-radio-group-item, .cn-switch, .cn-slider-*). Every number is one of the style's Tailwind classes.

/** `bg-input/90` and the like: a site colour at an alpha, as Tailwind's `color-mix(in oklab, var(--input) 90%, transparent)` does (core 1.11). */
const alpha = (name: string, a: number): Color => ({ style: `shadcn-${name}`, alpha: a })

/** dark:aria-invalid:border-destructive/50 (destructive in dark is #ff6467; the tint table stops at 40). */
export const DESTRUCTIVE_50_DARK = '#ff646780'

/** The look shared by the box controls (checkbox, radio): its edge, fill, ring and invalid ring. */
export type BoxValues = {
  /** rounded-[4px] (nova, new-york), rounded-[5px] (rhea), rounded-full (radio) */
  radius: number
  /** the border at rest: `border-input`, or `border-transparent` where the fill is the edge (rhea) */
  border: Color
  /** the fill: transparent over `dark:bg-input/30` (new-york, nova), or `bg-input/90` in both schemes (rhea). `dark` is a gap while core writes a dark layer after the checked one (dark-after-state): see blocks/tick.ts */
  fill: { light: Color; dark?: Color }
  /** `shadow-xs` (new-york only) */
  xs: boolean
  /** the focus ring: `ring-ring/50` (`ring-ring/30` in rhea), 3 px */
  ring: Color
  /** where the invalid ring is drawn: only while focused (new-york), or always (`aria-invalid:ring-3`: nova, rhea) */
  invalidRing: 'focus' | 'rest'
  /** `dark:aria-invalid:border-destructive/50` and `dark:aria-invalid:ring-destructive/40` (nova, rhea) */
  invalidDark: boolean
  /** the transition: new-york `transition-shadow` and rhea's are `all` (core's `colour` has no box-shadow), nova `transition-colors` is `colour`; none where the class list has none (nova, rhea radio) */
  transition?: { what: 'all' | 'colour'; ms: number }
  /** the box when checked: the fill, the edge and the mark (check or dot) */
  checked: { bg?: Color; border: Color; mark: Color }
  /** the size of the mark: the check is `size-3.5` (14 px); the dot is `size-2` (8 px) */
  mark: number
  /** the dot's size in dark (rhea: `dark:size-2.5`) */
  markDark?: number
}

const ringOf = (ring: Color) => ring
export { ringOf }

const nyBox: Omit<BoxValues, 'radius' | 'checked' | 'mark'> = {
  border: c('input'),
  fill: { light: TRANSPARENT, dark: c('input-30') },
  xs: true,
  ring: c('ring-50'),
  invalidRing: 'focus',
  invalidDark: false,
  transition: { what: 'all', ms: 150 },
}

// checkbox.tsx (new-york): size-4 rounded-[4px] border border-input shadow-xs transition-shadow, data-[state=checked]:border-primary bg-primary text-primary-foreground.
// nova: size-4 rounded-[4px] border-input data-checked:bg-primary border-primary, transition-colors, no shadow, focus-visible:ring-3, aria-invalid:ring-3 (at rest); rhea: rounded-[5px] border-transparent bg-input/90, transition-shadow.
export const checkboxValues: Record<StyleName, BoxValues> = {
  'new-york': { ...nyBox, radius: 4, checked: { bg: c('primary'), border: c('primary'), mark: c('primary-foreground') }, mark: 14 },
  nova: { ...nyBox, radius: 4, xs: false, invalidRing: 'rest', invalidDark: true, transition: { what: 'colour', ms: 150 }, checked: { bg: c('primary'), border: c('primary'), mark: c('primary-foreground') }, mark: 14 },
  rhea: { ...nyBox, radius: 5, border: TRANSPARENT, fill: { light: alpha('input', 0.9) }, xs: false, ring: c('ring-30'), invalidRing: 'rest', invalidDark: true, checked: { bg: c('primary'), border: c('primary'), mark: c('primary-foreground') }, mark: 14 },
}

// radio-group-item (new-york): aspect-square size-4 rounded-full border border-input text-primary shadow-xs transition-[color,box-shadow]; the dot is a lucide circle at size-2 fill-primary, and a checked item keeps its edge.
// nova: data-checked:bg-primary border-primary, the dot `bg-primary-foreground size-2`, no transition class. rhea: bg-input/90 border-transparent, checked bg-primary, the dot size-2 (size-2.5 in dark), no transition class.
export const radioValues: Record<StyleName, BoxValues & { gap: number }> = {
  'new-york': { ...nyBox, radius: 999, gap: 12, checked: { border: c('input'), mark: c('primary') }, mark: 8 }, // CircleIcon size-2 draws a 7.33 px circle, anti-aliased; a css box is painted at a pixel-snapped size, so the dot draws about 8 px with anti-aliased edges (7.33 gives the same box) where the svg disc is about 7.2 px (gap radio-dot-snap)
  nova: { ...nyBox, radius: 999, gap: 8, xs: false, invalidRing: 'rest', invalidDark: true, transition: undefined, checked: { bg: c('primary'), border: c('primary'), mark: c('primary-foreground') }, mark: 8 },
  rhea: { ...nyBox, radius: 999, gap: 12, border: TRANSPARENT, fill: { light: alpha('input', 0.9) }, xs: false, ring: c('ring-30'), invalidRing: 'rest', invalidDark: true, transition: undefined, checked: { bg: c('primary'), border: TRANSPARENT, mark: c('primary-foreground') }, mark: 8, markDark: 10 },
}

export type SwitchValues = {
  /** the track: 32 x 18.4 (h-[1.15rem], core's own `1.15em` at a 16 px row), or `h-5 w-8` (rhea: 20 px, a whole number core takes) */
  track: { width?: number; height?: number }
  /** the sm track (24 x 14, rhea 24 x 16) */
  sm: { width: number; height: number; thumb: number }
  /** the thumb: size-4 (16) */
  thumb: number
  /** `shadow-xs` on the track (new-york) */
  xs: boolean
  /** `shadow-sm` on the thumb (rhea) */
  thumbShadow: boolean
  /** `border-2` (rhea) against `border border-transparent` (new-york, nova) */
  borderWidth: number
  /** core's tick track has `padding: 1px` on top of its border: with no border drawn, that padding is shadcn's transparent 1 px border (new-york, nova); rhea's `border-2` is core's 1 px border plus that padding (gap switch-border) */
  noBorder: boolean
  /** unchecked fill `bg-input` (new-york, nova) or `bg-input/90` (rhea); dark `dark:bg-input/80` (new-york, nova) */
  off: { light: Color; dark?: Color }
  borderOff: Color
  ring: Color
  invalidRing: 'focus' | 'rest'
  invalidDark: boolean
  /** the control itself changes when invalid: new-york's switch has no aria-invalid classes (only the label turns destructive, as a Field's data-invalid does) */
  invalidControl: boolean
  transition: { what: 'all'; ms: number }
}

export const switchValues: Record<StyleName, SwitchValues> = {
  'new-york': { track: {}, sm: { width: 24, height: 14, thumb: 12 }, thumb: 16, xs: true, thumbShadow: false, borderWidth: 1, noBorder: true, off: { light: c('input'), dark: c('input-80') }, borderOff: TRANSPARENT, ring: c('ring-50'), invalidRing: 'focus', invalidDark: false, invalidControl: false, transition: { what: 'all', ms: 150 } },
  nova: { track: {}, sm: { width: 24, height: 14, thumb: 12 }, thumb: 16, xs: false, thumbShadow: false, borderWidth: 1, noBorder: true, off: { light: c('input'), dark: c('input-80') }, borderOff: TRANSPARENT, ring: c('ring-50'), invalidRing: 'rest', invalidDark: true, invalidControl: true, transition: { what: 'all', ms: 150 } },
  rhea: { track: { width: 32, height: 20 }, sm: { width: 24, height: 16, thumb: 12 }, thumb: 16, xs: false, thumbShadow: true, borderWidth: 2, noBorder: false, off: { light: alpha('input', 0.9) }, borderOff: TRANSPARENT, ring: c('ring-30'), invalidRing: 'rest', invalidDark: true, invalidControl: true, transition: { what: 'all', ms: 150 } },
}

export type SliderValues = {
  /** the track: h-1.5 (6, new-york), h-1 (4, nova and rhea) */
  track: number
  /** `bg-muted` (new-york, nova) or `bg-input/90` (rhea) */
  trackFill: Color
  /** the thumb: size-4 (16), nova size-3 (12) */
  thumb: number
  /** `bg-white` */
  thumbFill: Color
  /** the ring that grows on hover and focus: ring-ring/50 4 px (new-york), 3 px (nova); rhea ring-ring/30 4 px over a 1 px ring-black/10 */
  ring: Color
  ringWidth: number
}

export const sliderValues: Record<StyleName, SliderValues> = {
  'new-york': { track: 6, trackFill: c('muted'), thumb: 16, thumbFill: '#ffffff', ring: c('ring-50'), ringWidth: 4 },
  nova: { track: 4, trackFill: c('muted'), thumb: 12, thumbFill: '#ffffff', ring: c('ring-50'), ringWidth: 3 },
  rhea: { track: 4, trackFill: alpha('input', 0.9), thumb: 16, thumbFill: '#ffffff', ring: c('ring-30'), ringWidth: 4 },
}
