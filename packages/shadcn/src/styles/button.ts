import type { Color } from '@culmjs/core'
import { c, DESTRUCTIVE_TINT as tint } from '../palette.ts'
import type { Layers } from '../blocks/style.ts'
import type { StyleName } from './index.ts'

// shadcn.button: the numbers and colours of each style. new-york is new-york-v4 button.tsx at c666d3cf; every number is one of its Tailwind classes (h-9 is 36, gap-1.5 is 6, text-sm is 14 over 20).

/** A button with a label: height, side padding (and top and bottom where the class has them), gap, type size over line, corner where the size sets one. */
export type TextSize = { h: number; px: number; py?: number; gap: number; font: number; line: number; radius?: number }
/** A button for one icon: a square. Its font size is the icon's: size-4 is 16, size-3 is 12. */
export type IconSize = { n: number; font: number; line: number; radius?: number }

export type ButtonValues = {
  /** the corner of every size that sets none */
  radius: number
  /** width of the transparent border under the fill (nova and rhea: `border border-transparent bg-clip-padding`); 0 where there is none. Core cannot clip a fill to the padding box, so the button is inset by this much (margin) and the "border" is a shadow ring. */
  edge: number
  /** layers every button starts with besides `base`: the tree must start with a layer a variant may write later */
  start: Layers
  variants: Record<string, Layers>
  sizes: Record<string, TextSize | IconSize>
}

// ring-[3px] ring-ring/50: a 3 px shadow layer, after the xs shadow where there is one.
const ring = (color: Color) => ({ x: 0, y: 0, blur: 0, spread: 3, color })
const xs = { style: 'shadcn-shadow-xs' }

const newYork: ButtonValues = {
  radius: 8,
  edge: 0,
  start: { dark: {} },
  // Each variant writes every path it owns; a path another variant writes and this one does not is cleared when the variant is chosen.
  // Core's `dark` layer is written after the state layers at the same weight, so a property set there cannot also change on hover or focus: the dark cells of outline, ghost and destructive that need it are gaps (SOURCE.md, Gaps).
  variants: {
    default: {
      base: { bg: c('primary'), color: c('primary-foreground') },
      hover: { bg: c('primary-90') },
      focus: { shadow: [ring(c('ring-50'))] },
    },
    secondary: {
      base: { bg: c('secondary'), color: c('secondary-foreground') },
      hover: { bg: c('secondary-80') },
      focus: { shadow: [ring(c('ring-50'))] },
    },
    // dark:border-input is `input` in both schemes (light --border and --input are one value), so the border colour needs no dark layer at rest.
    outline: {
      base: { bg: c('background'), color: c('foreground'), border: { width: 1, color: c('input') }, shadow: xs },
      hover: { bg: c('accent'), color: c('accent-foreground') },
      focus: { borderColor: c('ring'), shadow: [ring(c('ring-50')), xs] },
      // in dark, dark:border-input comes after focus-visible:border-ring at the same weight, so the border stays `input` on focus; a dark layer is written after the focus layer, the same
      dark: { bg: c('input-30'), borderColor: c('input') },
    },
    ghost: {
      base: { color: c('foreground') },
      hover: { bg: c('accent'), color: c('accent-foreground') },
      focus: { shadow: [ring(c('ring-50'))] },
    },
    destructive: {
      base: { bg: c('destructive'), color: '#ffffff' },
      hover: { bg: tint[90].light },
      focus: { shadow: [ring(tint[20].light)] },
      dark: { bg: tint[60].dark },
    },
    link: {
      base: { color: c('primary'), underlineOffset: 4 },
      hover: { underline: true },
      focus: { shadow: [ring(c('ring-50'))] },
    },
  },
  sizes: {
    default: { h: 36, px: 16, py: 8, gap: 8, font: 14, line: 20 },
    xs: { h: 24, px: 8, gap: 4, font: 12, line: 16 },
    sm: { h: 32, px: 12, gap: 6, font: 14, line: 20 },
    lg: { h: 40, px: 24, gap: 8, font: 14, line: 20 },
    icon: { n: 36, font: 16, line: 20 },
    'icon-xs': { n: 24, font: 12, line: 16 },
    'icon-sm': { n: 32, font: 16, line: 20 },
    'icon-lg': { n: 40, font: 16, line: 20 },
  },
}

export const buttonValues: Record<StyleName, ButtonValues> = { 'new-york': newYork }
