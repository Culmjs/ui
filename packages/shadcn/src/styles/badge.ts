import type { Color } from '@culmjs/core'
import { c, DESTRUCTIVE_TINT as tint, TRANSPARENT } from '../palette.ts'
import type { Layers } from '../blocks/style.ts'
import type { StyleName } from './index.ts'

// shadcn.badge: the numbers of each style. new-york is new-york-v4 badge.tsx at c666d3cf; nova and rhea are bases/base/ui/badge.tsx with registry/styles/style-<style>.css (.cn-badge, .cn-badge-variant-*).
// A badge is a <span> that hovers only where the variant says (`[a&]:hover:` in new-york, `[a]:hover:` in nova and rhea) or an <a> (asChild with a link), which hovers always. Two looks: `badge` (a row holding a text) and `link` (a button, which compiles to an <a>).
export type BadgeVariant = 'default' | 'secondary' | 'destructive' | 'outline' | 'ghost' | 'link'
export const BADGE_VARIANTS: readonly BadgeVariant[] = ['default', 'secondary', 'destructive', 'outline', 'ghost', 'link']
export type BadgeVariantLayers = { badge: Layers; link: Layers }

export type BadgeValues = {
  /** how the transition is written: new-york `transition-[color,box-shadow]` (core's `colour`: colour, fill and border; the ring appears at once, gap badge-ring-transition) or nova's and rhea's `transition-all` (core's `all`) */
  transition: 'colour' | 'all'
  /** `has-data-[icon=inline-start]:pl-1.5`: the icon pulls 2 px of the left padding in (nova and rhea); new-york none */
  iconPull: number
  /** each variant's layers on the span (`badge`) and on the <a> (`link`). Padding is the vertical py-0.5 with the transparent border (3 in new-york; nova's `h-5` is 20, so 2 each side round the 16 px line) and px-2 with it (9); a visible border takes 1 px from the padding.
   * Nova and rhea: the span hovers too where the class is not `[a]:` (ghost, link). */
  variants: Record<BadgeVariant, BadgeVariantLayers>
}

const ring = (color: Color) => ({ x: 0, y: 0, blur: 0, spread: 3, color })
const WHITE = '#ffffff'

// ---------- new-york (the old code, verbatim) ----------
// border border-transparent: a transparent border is the same pixels as 1 px more padding (the fill paints under it). On the <a>, focus-visible:border-ring turns the border on and takes the 1 px back from the padding, so the badge does not move.
const nyPad: [number, number, number, number] = [3, 9, 3, 9]
const nyPadBorder: [number, number, number, number] = [2, 8, 2, 8]
const nyFocusFilled = (shadow: Color): Layers['focus'] => ({ border: { width: 1, color: c('ring') }, padding: nyPadBorder, shadow: [ring(shadow)] })
// Each variant writes every path it owns on both nodes; the hover and focus layers exist on the <a> only. `text-white` is `#ffffff` (the button's too).
// dark:bg-destructive/60 is the dark layer. On the <a>, [a&]:hover:bg-destructive/90 weighs more than dark:bg-destructive/60 in shadcn (an element selector), so shadcn's dark hover shows; a dark layer is written after hover here, so it does not (gap dark-after-state).
const newYork: Record<BadgeVariant, BadgeVariantLayers> = {
  default: {
    badge: { base: { bg: c('primary'), color: c('primary-foreground'), padding: nyPad } },
    link: { base: { bg: c('primary'), color: c('primary-foreground'), padding: nyPad }, hover: { bg: c('primary-90') }, focus: nyFocusFilled(c('ring-50')) },
  },
  secondary: {
    badge: { base: { bg: c('secondary'), color: c('secondary-foreground'), padding: nyPad } },
    link: { base: { bg: c('secondary'), color: c('secondary-foreground'), padding: nyPad }, hover: { bg: c('secondary-90') }, focus: nyFocusFilled(c('ring-50')) },
  },
  destructive: {
    badge: { base: { bg: c('destructive'), color: WHITE, padding: nyPad }, dark: { bg: tint[60].dark } },
    link: { base: { bg: c('destructive'), color: WHITE, padding: nyPad }, hover: { bg: tint[90].light }, focus: nyFocusFilled(tint[20].light), dark: { bg: tint[60].dark } },
  },
  outline: {
    badge: { base: { color: c('foreground'), border: { width: 1, color: c('border') }, padding: nyPadBorder } },
    link: {
      base: { color: c('foreground'), border: { width: 1, color: c('border') }, padding: nyPadBorder },
      hover: { bg: c('accent'), color: c('accent-foreground') },
      focus: { borderColor: c('ring'), shadow: [ring(c('ring-50'))] },
    },
  },
  // ghost has no colour of its own: it takes the surrounding text colour. An <a> takes the page's brand colour unless told otherwise, hence `ink` on the link.
  ghost: {
    badge: { base: { padding: nyPad } },
    link: { base: { color: 'ink', padding: nyPad }, hover: { bg: c('accent'), color: c('accent-foreground') }, focus: nyFocusFilled(c('ring-50')) },
  },
  link: {
    badge: { base: { color: c('primary'), underlineOffset: 4, padding: nyPad } },
    link: { base: { color: c('primary'), underlineOffset: 4, padding: nyPad }, hover: { underline: true }, focus: nyFocusFilled(c('ring-50')) },
  },
}

// ---------- nova and rhea (the same rules: the radius, rounded-4xl or rounded-2xl, is a pill at h-5 in both) ----------
// .cn-badge: h-5 gap-1 rounded-4xl border border-transparent px-2 py-0.5 text-xs font-medium transition-all; the base cva adds focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50.
// transition-all would animate a padding that gives back what a border takes (new-york's trick), so the 1 px border is there at rest, transparent, and focus only changes its colour: the box never moves. The fill paints under it.
const edge = { border: { width: 1, color: TRANSPARENT }, padding: [1, 8, 1, 8] as [number, number, number, number] }
const linkEdge = { border: edge.border }
const focus = (shadow: Color): Layers['focus'] => ({ borderColor: c('ring'), shadow: [ring(shadow)] })
const hoverMuted = { bg: c('muted'), color: c('muted-foreground') }
const base: Record<BadgeVariant, BadgeVariantLayers> = {
  // bg-primary text-primary-foreground [a]:hover:bg-primary/80
  default: {
    badge: { base: { bg: c('primary'), color: c('primary-foreground'), ...edge } },
    link: { base: { bg: c('primary'), color: c('primary-foreground'), ...linkEdge }, hover: { bg: c('primary-80') }, focus: focus(c('ring-50')) },
  },
  secondary: {
    badge: { base: { bg: c('secondary'), color: c('secondary-foreground'), ...edge } },
    link: { base: { bg: c('secondary'), color: c('secondary-foreground'), ...linkEdge }, hover: { bg: c('secondary-80') }, focus: focus(c('ring-50')) },
  },
  // bg-destructive/10 text-destructive dark:bg-destructive/20 [a]:hover:bg-destructive/20 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 (core's darkFocus: the dark ring changes on focus where the dark fill is set)
  destructive: {
    badge: { base: { bg: tint[10].light, color: c('destructive'), ...edge }, dark: { bg: tint[20].dark } },
    link: {
      base: { bg: tint[10].light, color: c('destructive'), ...linkEdge },
      hover: { bg: tint[20].light },
      focus: focus(tint[20].light),
      dark: { bg: tint[20].dark },
      darkFocus: { shadow: [ring(tint[40].dark)] },
    },
  },
  // border-border text-foreground [a]:hover:bg-muted [a]:hover:text-muted-foreground
  outline: {
    badge: { base: { color: c('foreground'), ...edge, border: { width: 1, color: c('border') } } },
    link: {
      base: { color: c('foreground'), ...linkEdge, border: { width: 1, color: c('border') } },
      hover: hoverMuted,
      focus: focus(c('ring-50')),
    },
  },
  // hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50: on the span too (it is not [a]:)
  ghost: {
    badge: { base: { ...edge }, hover: hoverMuted, darkHover: { bg: c('muted-50') } },
    link: { base: { color: 'ink', ...linkEdge }, hover: hoverMuted, darkHover: { bg: c('muted-50') }, focus: focus(c('ring-50')) },
  },
  // text-primary underline-offset-4 hover:underline: on the span too
  link: {
    badge: { base: { color: c('primary'), underlineOffset: 4, ...edge }, hover: { underline: true } },
    link: { base: { color: c('primary'), underlineOffset: 4, ...linkEdge }, hover: { underline: true }, focus: focus(c('ring-50')) },
  },
}

export const badgeValues: Record<StyleName, BadgeValues> = {
  'new-york': { transition: 'colour', iconPull: 0, variants: newYork },
  nova: { transition: 'all', iconPull: 2, variants: base },
  rhea: { transition: 'all', iconPull: 2, variants: base },
}
