import type { Node } from '@culmjs/core'
import { c, TRANSPARENT } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'

// The placement and opening shared by shadcn.popover, shadcn.hover-card, shadcn.tooltip and shadcn.dropdown-menu.
// The popover and the dropdown menu are core's anchored popover layer (`anchoredPlace` below). The hover card and the tooltip are still state panels (`place`): a hover or a focus cannot open a popover layer (core's script only shows one that is open at load), so their wrapper is `position: relative`, the panel `position: absolute` against it, with no flip, no shift and no outside-click close (SOURCE.md, gaps popup-anchor, popup-outside-click).
// shadcn's popper puts the content `sideOffset` px off the trigger on `side`, aligned at `align`; tw-animate-css (`slide-in-from-*-2`, `zoom-in-95`, `fade-in-0`) plays it from 8 px back, 95 % and clear, over 150 ms (`duration-100` in nova and rhea) on CSS `ease`.

export type Side = 'bottom' | 'top' | 'right' | 'left'
export type Align = 'start' | 'center' | 'end'
export const SIDES: readonly Side[] = ['bottom', 'top', 'right', 'left']
export const ALIGNS: readonly Align[] = ['start', 'center', 'end']
export type Decl = NonNullable<NonNullable<Node['style']>['base']>
const px = (n: number) => ({ n, unit: 'px' as const })
const pct = (n: number) => ({ n, unit: '%' as const })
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

/** `base`: the closed panel (the opening's start: moved back, small, clear). `shown`: what the state writes. Both set `move`, so the opening restates the whole transform. */
export function place(side: Side, align: Align, offset: number, bridge = false): { base: Decl; shown: Decl } {
  const across = side === 'bottom' || side === 'top'
  // the edge the panel hangs from, and the corner it aligns to
  const inset: NonNullable<Decl['inset']> = across
    ? { [side === 'bottom' ? 'top' : 'bottom']: pct(100), ...(align === 'start' ? { left: px(0) } : align === 'end' ? { right: px(0) } : { left: pct(50) }) }
    : { [side === 'right' ? 'left' : 'right']: pct(100), ...(align === 'start' ? { top: px(0) } : align === 'end' ? { bottom: px(0) } : { top: pct(50) }) }
  const gap: [number, number, number, number] = side === 'bottom' ? [offset, 0, 0, 0] : side === 'top' ? [0, 0, offset, 0] : side === 'right' ? [0, 0, 0, offset] : [0, offset, 0, 0]
  // `bridge`: the gap is padding of the placed box (a transparent frame around the card), not margin, so the pointer is over the hovered panel while it crosses it
  const margin = bridge ? ([0, 0, 0, 0] as [number, number, number, number]) : gap
  const centre = align === 'center' ? pct(-50) : px(0)
  const rest = { x: across ? centre : px(0), y: across ? px(0) : centre }
  const back = { bottom: { x: 0, y: -SLIDE }, top: { x: 0, y: SLIDE }, right: { x: -SLIDE, y: 0 }, left: { x: SLIDE, y: 0 } }[side]
  const from = { x: back.x ? px(back.x) : rest.x, y: back.y ? px(back.y) : rest.y }
  return {
    base: { hidden: true, position: 'absolute', z: 50, inset, margin, ...(bridge ? { padding: gap } : {}), move: from, scale: 0.95, opacity: 0, origin: ORIGIN[side][align] },
    shown: { hidden: false, move: rest, scale: 1, opacity: 1 },
  }
}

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
 * Nova's and rhea's trigger is filled while its popup is open (`aria-expanded:bg-muted`, and `dark:aria-expanded:bg-input/30` in nova, clear in rhea). A popover layer's trigger has no open layer in core and the browser writes no aria-expanded, so the panel reports its own opening: its `enter-view` and `leave-view`
 * (a closed popover is `display: none`, so it leaves view however it closes: Escape, a click outside, a second click, another popup opening) write the state `<trigger>-open` on `host`, the column that holds the trigger and the panel.
 * The fill is a node before the trigger (`<trigger>fill`: hidden in base, shown by the state, with its own dark value, because a state layer has no scheme), laid over the button's box (the panel is in the top layer, so the host is as big as the trigger) and under the button, whose own fill goes clear while the state is on.
 * New York has no open fill and is left as it is. `host` is changed in place; the trigger and the panel keep their ids, and the fill is a style-only node of Nova and Rhea (styles.spec STYLE_ONLY).
 */
export function openFill(style: StyleName, host: Node, triggerId: string, panelId: string): Node {
  if (style === 'new-york') return host
  const i = host.children!.findIndex((x) => x.id === triggerId)
  const t = host.children![i]
  const panel = host.children!.find((x) => x.id === panelId)!
  const radius = Number((t.style!.base as { radius?: number }).radius ?? 0)
  const state = `${triggerId}-open`
  host.state = [...(host.state ?? []), { name: state, values: 'on-off', initial: 'off' }]
  host.style = { ...host.style, base: { ...host.style!.base, position: 'relative' } }
  panel.on = [...(panel.on ?? []), { on: 'enter-view', do: { set: state, to: 'on' } }, { on: 'leave-view', do: { set: state, to: 'off' } }]
  t.style = { ...t.style, base: { ...t.style!.base, position: 'relative' }, when: [...(t.style!.when ?? []), { state, is: 'on', decl: { bg: TRANSPARENT } }] }
  const fill: Node = {
    id: `${triggerId}fill`,
    kind: 'column',
    name: 'Open fill',
    slot: {},
    style: {
      base: { hidden: true, position: 'absolute', inset: { left: px(1), top: px(1), right: px(1), bottom: px(1) }, radius: Math.max(0, radius - 1), bg: c('muted') },
      dark: { bg: style === 'nova' ? c('input-30') : TRANSPARENT },
      when: [{ state, is: 'on', decl: { hidden: false } }],
    },
  }
  host.children!.splice(i, 0, fill)
  return host
}
