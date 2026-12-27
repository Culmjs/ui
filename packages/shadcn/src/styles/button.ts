import type { Color } from '@culmjs/core'
import { c, DESTRUCTIVE_TINT as tint, TRANSPARENT } from '../palette.ts'
import type { Layers } from '../blocks/style.ts'
import type { StyleName } from './index.ts'

// shadcn.button: the numbers and colours of each style. new-york is new-york-v4 button.tsx at c666d3cf; every number is one of its Tailwind classes (h-9 is 36, gap-1.5 is 6, text-sm is 14 over 20).

/** A button with a label: height, side padding (and top and bottom where the class has them), gap, type size over line, corner where the size sets one. */
export type TextSize = { h: number; px: number; py?: number; gap: number; font: number; line: number; radius?: number }
/** A button for one icon: a square. Its font size is the icon's: size-4 is 16, size-3 is 12. */
export type IconSize = { n: number; font: number; line: number; radius?: number }

/** The keys of a button table are these unions, and a table's values are required: a style without `ghost`, or without `icon-xs`, does not compile. They are also the order of the Variant and Size selects. */
export const BUTTON_VARIANTS = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'] as const
export type ButtonVariant = (typeof BUTTON_VARIANTS)[number]
export const BUTTON_SIZES = ['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'] as const
export type ButtonSize = (typeof BUTTON_SIZES)[number]

export type ButtonValues = {
  /** the corner of every size that sets none */
  radius: number
  /** nova and rhea: `border border-transparent bg-clip-padding`, a 1 px border that draws nothing and a fill that stops inside it (core's `bgClip: 'padding'`); false in New York. */
  clip: boolean
  /** layers every button starts with besides `base`: the tree must start with a layer a variant may write later */
  start: Layers
  variants: Record<ButtonVariant, Layers>
  sizes: Record<ButtonSize, TextSize | IconSize>
}

// ring-[3px] ring-ring/50: a 3 px shadow layer, after the xs shadow where there is one.
const ring = (color: Color) => ({ x: 0, y: 0, blur: 0, spread: 3, color })
const xs = { style: 'shadcn-shadow-xs' }

const newYork: ButtonValues = {
  radius: 8,
  clip: false,
  start: { dark: {}, darkHover: {} },
  // Each variant writes every path it owns; a path another variant writes and this one does not is cleared when the variant is chosen.
  // Core's `dark` layer is written after the state layers at the same weight, so a property set there cannot also change on hover or focus: the dark cells of outline, ghost and destructive that need it are gaps (SOURCE.md, Gaps).
  variants: {
    default: {
      base: { bg: c('primary'), color: c('primary-foreground') },
      hover: { bg: c('primary-90') },
      focus: { outline: 'none' as const, shadow: [ring(c('ring-50'))] },
    },
    secondary: {
      base: { bg: c('secondary'), color: c('secondary-foreground') },
      hover: { bg: c('secondary-80') },
      focus: { outline: 'none' as const, shadow: [ring(c('ring-50'))] },
    },
    // dark:border-input is `input` in both schemes (light --border and --input are one value), so the border colour needs no dark layer at rest.
    outline: {
      base: { bg: c('background'), color: c('foreground'), border: { width: 1, color: c('input') }, shadow: xs },
      hover: { bg: c('accent'), color: c('accent-foreground') },
      focus: { borderColor: c('ring'), outline: 'none' as const, shadow: [ring(c('ring-50')), xs] },
      // in dark, dark:border-input comes after focus-visible:border-ring at the same weight, so the border stays `input` on focus; a dark layer is written after the focus layer, the same
      dark: { bg: c('input-30'), borderColor: c('input') },
      // dark:hover:bg-input/50 (new-york-v4 button.tsx), after `dark` by core's darkHover layer
      darkHover: { bg: c('input-50') },
    },
    ghost: {
      base: { color: c('foreground') },
      hover: { bg: c('accent'), color: c('accent-foreground') },
      focus: { outline: 'none' as const, shadow: [ring(c('ring-50'))] },
    },
    destructive: {
      base: { bg: c('destructive'), color: '#ffffff' },
      hover: { bg: tint[90].light },
      focus: { outline: 'none' as const, shadow: [ring(tint[20].light)] },
      dark: { bg: tint[60].dark },
    },
    link: {
      base: { color: c('primary'), underlineOffset: 4 },
      hover: { underline: true },
      focus: { outline: 'none' as const, shadow: [ring(c('ring-50'))] },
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

// nova and rhea: registry/styles/style-<name>.css (.cn-button*) over bases/base/ui/button.tsx. Every button has `border border-transparent bg-clip-padding`: a 1 px border that draws nothing, and a fill that stops inside it.
// Core draws both (`border` and `bgClip: 'padding'`), so the box is shadcn's box and a variant's border colour is its own (outline: border-border; focus: border-ring).
const edge = (color: Color) => ({ border: { width: 1, color } })
// focus-visible:ring-3: a 3 px shadow outside the border box
const ring3 = (color: Color) => ({ x: 0, y: 0, blur: 0, spread: 3, color })
// active:not-aria-[haspopup]:translate-y-px: core's `pressed` layer (:active) moves the button down 1 px
const pressed = { move: { x: { n: 0, unit: 'px' as const }, y: { n: 1, unit: 'px' as const } } }

type Insetted = { radius: number; ring: 'ring-50' | 'ring-30'; outlineDark: 'input' | 'clear'; sizes: ButtonValues['sizes'] }

/** The variants of nova and rhea: the same, but for the ring's strength (ring-ring/50, ring-ring/30) and the outline variant's dark fill. */
const inset = ({ radius, ring, outlineDark, sizes }: Insetted): ButtonValues => {
  // outline-none: core draws its own 2 px outline on a focused button unless told not to
  const focused = { borderColor: c('ring'), outline: 'none' as const, shadow: [ring3(c(ring))] }
  const clear = edge(TRANSPARENT)
  return {
    radius,
    clip: true,
    // every layer a variant writes must be there from the start, and pressed is the same for every variant
    start: { dark: {}, darkHover: {}, darkFocus: {}, pressed },
    variants: {
      default: {
        base: { bg: c('primary'), color: c('primary-foreground'), ...clear },
        hover: { bg: c('primary-80') },
        focus: focused,
      },
      secondary: {
        base: { bg: c('secondary'), color: c('secondary-foreground'), ...clear },
        hover: { bg: c('secondary-mix') },
        focus: focused,
      },
      outline: {
        base: { bg: c('background'), color: c('foreground'), ...edge(c('border')) },
        hover: { bg: c('muted'), color: c('foreground') },
        focus: focused,
        // The dark layer is written after the focus layer, and darkHover and darkFocus after dark (core's `darkHover` and `darkFocus` layers close the dark-after-state gap).
        ...(outlineDark === 'input'
          ? {
              // nova: dark:bg-input/30 dark:border-input dark:hover:bg-input/50. dark:border-input (white at 15%) wins over focus-visible:border-ring, and the dark layer is written after the focus layer.
              dark: { bg: c('input-30'), borderColor: c('input') },
              darkHover: { bg: c('input-50') },
            }
          : {
              // rhea: dark:bg-transparent dark:hover:bg-input/30, and the border stays border-border
              dark: { bg: TRANSPARENT },
              darkHover: { bg: c('input-30') },
            }),
      },
      ghost: {
        base: { color: c('foreground'), ...clear },
        hover: { bg: c('muted'), color: c('foreground') },
        focus: focused,
        darkHover: { bg: c('muted-50') },
      },
      destructive: {
        base: { bg: tint[10].light, color: c('destructive'), ...clear },
        hover: { bg: tint[20].light },
        // focus-visible:border-destructive/40 focus-visible:ring-destructive/20
        focus: { borderColor: tint[40].light, outline: 'none' as const, shadow: [ring3(tint[20].light)] },
        dark: { bg: tint[20].dark },
        darkHover: { bg: tint[30].dark },
        // dark: border and ring are both destructive/40
        darkFocus: { borderColor: tint[40].dark, outline: 'none' as const, shadow: [ring3(tint[40].dark)] },
      },
      link: {
        base: { color: c('primary'), underlineOffset: 4, ...clear },
        hover: { underline: true },
        focus: focused,
      },
    },
    sizes,
  }
}

// Sizes: the h-*, px-*, gap-* and text-* of .cn-button-size-* (style-nova.css). A size that sets a corner of its own (nova's xs and sm) says so, and then every size does: choosing a size clears every path any size writes.
const novaSizes: ButtonValues['sizes'] = {
  default: { h: 32, px: 10, gap: 6, font: 14, line: 20, radius: 10 },
  xs: { h: 24, px: 8, gap: 4, font: 12, line: 16, radius: 8 },
  // text-[0.8rem] sets a size and no line height: the line is the page's 1.5
  sm: { h: 28, px: 10, gap: 4, font: 12.8, line: 19.2, radius: 8 },
  lg: { h: 36, px: 10, gap: 6, font: 14, line: 20, radius: 10 },
  icon: { n: 32, font: 16, line: 20, radius: 10 },
  'icon-xs': { n: 24, font: 12, line: 16, radius: 8 },
  'icon-sm': { n: 28, font: 16, line: 20, radius: 8 },
  'icon-lg': { n: 36, font: 16, line: 20, radius: 10 },
}

// rhea (style-rhea.css): rounded-2xl on every size (--radius-2xl, 1.8 x the base radius, 18 px), wider padding, text-sm on sm
const rheaSizes: ButtonValues['sizes'] = {
  default: { h: 32, px: 12, gap: 6, font: 14, line: 20 },
  xs: { h: 24, px: 10, gap: 4, font: 12, line: 16 },
  sm: { h: 28, px: 12, gap: 4, font: 14, line: 20 },
  lg: { h: 36, px: 16, gap: 6, font: 14, line: 20 },
  icon: { n: 32, font: 16, line: 20 },
  'icon-xs': { n: 24, font: 12, line: 16 },
  'icon-sm': { n: 28, font: 16, line: 20 },
  'icon-lg': { n: 36, font: 16, line: 20 },
}

export const buttonValues: Record<StyleName, ButtonValues> = {
  'new-york': newYork,
  nova: inset({ radius: 10, ring: 'ring-50', outlineDark: 'input', sizes: novaSizes }),
  rhea: inset({ radius: 18, ring: 'ring-30', outlineDark: 'clear', sizes: rheaSizes }),
}
