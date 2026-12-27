import type { Color } from '@culmjs/core'
import { c, TRANSPARENT } from '../palette.ts'
import type { StyleName } from './index.ts'

// shadcn.input-group: the numbers and colours of each style. new-york is new-york-v4 input-group.tsx at c666d3cf; nova and rhea are bases/base/ui/input-group.tsx with registry/styles/style-<style>.css (.cn-input-group*).
// Every number is one of the style's Tailwind classes (pl-2 is 8, pl-1.5 6, px-2.5 10, py-1.5 6, pt-2.5 10, h-9 36, h-8 32).

export type InputGroupValues = {
  /** h-9 (36) or h-8 (32): the group's height, border and all */
  height: number
  /** rounded-md (8), rounded-lg (10), rounded-2xl (18) */
  radius: number
  /** `border-input`, or `border-transparent` where the fill is the edge (rhea) */
  border: Color
  /** the group's fill: `dark:bg-input/30` (new-york, nova), or `bg-input/50` in both schemes (rhea) */
  fill: { light?: Color; dark?: Color }
  /** `shadow-xs` (new-york only) */
  xs: boolean
  /** the group's ring while its input has focus (`has-[[data-slot=input-group-control]:focus-visible]:ring-3` ring-ring/50 or /30): drawn by core's `focusWithin` layer (new-york's class is `ring-[3px]`) */
  focus: { ring: Color; transition: { what: 'all' | 'colour'; ms: number } }
  /** `has-[[data-slot][aria-invalid=true]]:ring-3`: the invalid ring at rest (nova, rhea); new-york has the colour class only, so no ring */
  invalidRing: boolean
  /** `has-disabled:bg-input/50 dark:has-disabled:bg-input/80 has-disabled:opacity-50` on the group (nova) */
  disabledFill?: { light: Color; dark: Color }
  /** the addon: `py-1.5`, and `pl`/`pr` of the inline-start and inline-end aligns (pl-3 or pl-2) */
  addon: { py: number; inline: number; blockX: number; blockStart: number; blockEnd: number }
  /** the input's side padding (px-3 or px-2.5) and the one next to an addon (`has-[>[data-align=inline-start]]:[&>input]:pl-2`, pl-1.5); py-1 (4) */
  input: { px: number; near: number; py: number; blockGap: number }
  /** the textarea: py-3 (12) or py-2 (8) over px-3 or px-2.5, min-h-16 */
  textarea: { px: number; py: number }
  /** the button's right (or left) distance from the group: the addon's padding less the `has-[>button]:mr-[-…]` pull (new-york 12 - 7.2, nova and rhea 8 - 4.8) */
  buttonEdge: number
  /** the button: its corner (`rounded-[calc(var(--radius)-5px)]` 5 px in new-york, `-3px` 7 px in nova, rounded-xl 14 in rhea) and padding (px-2 over the default size's py-2 in new-york; px-1.5 and no py in nova and rhea) */
  button: { radius: number; px: number; py: number }
}

const newYork: InputGroupValues = {
  height: 36,
  radius: 8,
  border: c('input'),
  fill: { dark: c('input-30') },
  xs: true,
  focus: { ring: c('ring-50'), transition: { what: 'all', ms: 150 } },
  invalidRing: false,
  addon: { py: 6, inline: 12, blockX: 12, blockStart: 10, blockEnd: 10 },
  input: { px: 12, near: 8, py: 4, blockGap: 12 },
  textarea: { px: 12, py: 12 },
  buttonEdge: 4.8,
  button: { radius: 5, px: 8, py: 8 },
}

// nova: h-8 rounded-lg border-input, dark:bg-input/30, transition-colors, no shadow; the ring is ring-ring/50 ring-3; has-disabled: bg-input/50 (dark /80) and opacity-50; the addon is pl-2 / pr-2 / px-2.5 pt-2 / pb-2; the input px-2.5 with pl-1.5 beside an addon and pt-3 / pb-3 in a block group; the textarea py-2.
const nova: InputGroupValues = {
  height: 32,
  radius: 10,
  border: c('input'),
  fill: { dark: c('input-30') },
  xs: false,
  focus: { ring: c('ring-50'), transition: { what: 'colour', ms: 150 } },
  invalidRing: true,
  disabledFill: { light: c('input-50'), dark: c('input-80') },
  addon: { py: 6, inline: 8, blockX: 10, blockStart: 8, blockEnd: 8 },
  input: { px: 10, near: 6, py: 4, blockGap: 12 },
  textarea: { px: 10, py: 8 },
  buttonEdge: 3.2,
  button: { radius: 7, px: 6, py: 0 },
}

// rhea: h-8 rounded-2xl border-transparent bg-input/50, transition-[color,box-shadow] duration-200, ring-ring/30; no disabled fill; the rest is nova's, the button rounded-xl.
const rhea: InputGroupValues = {
  height: 32,
  radius: 18,
  border: TRANSPARENT,
  fill: { light: c('input-50') },
  xs: false,
  focus: { ring: c('ring-30'), transition: { what: 'all', ms: 200 } },
  invalidRing: true,
  addon: { py: 6, inline: 8, blockX: 10, blockStart: 8, blockEnd: 8 },
  input: { px: 10, near: 6, py: 4, blockGap: 12 },
  textarea: { px: 10, py: 8 },
  buttonEdge: 3.2,
  button: { radius: 14, px: 6, py: 0 },
}

export const inputGroupValues: Record<StyleName, InputGroupValues> = { 'new-york': newYork, nova, rhea }
