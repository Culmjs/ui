import type { Node } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'

// The placement and opening shared by shadcn.popover, shadcn.hover-card, shadcn.tooltip and shadcn.dropdown-menu.
// Every popup is core's anchored popover layer (`anchoredPlace` below); the hover card, the tooltip and a submenu open on hover (`props.openOn`).
// shadcn's popper puts the content `sideOffset` px off the trigger on `side`, aligned at `align`; tw-animate-css (`slide-in-from-*-2`, `zoom-in-95`, `fade-in-0`) plays it from 8 px back, 95 % and clear, over 150 ms (`duration-100` in nova and rhea) on CSS `ease`.

export type Side = 'bottom' | 'top' | 'right' | 'left'
export type Align = 'start' | 'center' | 'end'
export const SIDES: readonly Side[] = ['bottom', 'top', 'right', 'left']
export const ALIGNS: readonly Align[] = ['start', 'center', 'end']
export type Decl = NonNullable<NonNullable<Node['style']>['base']>
const px = (n: number) => ({ n, unit: 'px' as const })
const ORIGIN: Record<Side, Record<Align, NonNullable<Decl['origin']>>> = {
  bottom: { start: 'top-left', center: 'top', end: 'top-right' },
  top: { start: 'bottom-left', center: 'bottom', end: 'bottom-right' },
  right: { start: 'top-left', center: 'left', end: 'bottom-left' },
  left: { start: 'top-right', center: 'right', end: 'bottom-right' },
}
/** How far back the panel starts: 8 px (`slide-in-from-*-2`), on the side it comes from. */
const SLIDE = 8
/** The id of a look: the default is `default`, the others are named `<side>-<align>`. */
export const placementId = (side: Side, align: Align, dflt: readonly [Side, Align] = ['bottom', 'start']) => (side === dflt[0] && align === dflt[1] ? 'default' : `${side}-${align}`)

const INLINE: Record<Side, 'bottom' | 'top' | 'start' | 'end'> = { bottom: 'bottom', top: 'top', right: 'end', left: 'start' }
/**
 * An anchored popover layer (core `anchor`, beta10 Task 1.34): the browser opens it against its button, flips it at the window's edge and shows it in the top layer, so no `position`, `inset`, `z` or `hidden` is written.
 * `base`: the closed look, the start of the opening (moved back 8 px, small, clear); `open`: the resting look. The slide keeps the authored side when the layer flips (gap popup-flip-slide).
 */
export function anchoredPlace(side: Side, align: Align, offset: number): { base: Decl; open: Decl } {
  const back = { bottom: { x: 0, y: -SLIDE }, top: { x: 0, y: SLIDE }, right: { x: -SLIDE, y: 0 }, left: { x: SLIDE, y: 0 } }[side]
  return {
    base: { anchor: { side: INLINE[side], align, gap: offset }, move: { x: px(back.x), y: px(back.y) }, scale: 0.95, opacity: 0, origin: ORIGIN[side][align] },
    open: { move: { x: px(0), y: px(0) }, scale: 1, opacity: 1 },
  }
}

/** Tailwind's shadow-md and shadow-lg, the palette's styles. */
export const shadowOf = (which: 'md' | 'lg') => [{ style: `shadcn-shadow-${which}` }]

/**
 * Nova's and rhea's trigger is filled while its popup is open (`aria-expanded:bg-muted`; the outline button's own dark fill, input/30 in nova and clear in rhea, comes after it and stays). Core's `expanded` layer of a button that opens a layer (beta.10) holds while the layer is open, in css alone and however it closes (Escape, a click outside, another popup), so the trigger needs no state, no `enter-view` script and no fill node behind it.
 * Under the pointer in dark the button's `darkHover` wins, as `dark:hover:bg-input/50` does in shadcn. New York has no open fill.
 */
export const expandedFill = (style: StyleName): { expanded?: Decl } => (style === 'new-york' ? {} : { expanded: { bg: c('muted') } })
