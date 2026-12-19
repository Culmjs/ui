import type { Color } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from './index.ts'

// shadcn.accordion: the numbers of each style. new-york is new-york-v4 accordion.tsx at c666d3cf; nova and rhea are bases/base/ui/accordion.tsx with registry/styles/style-<style>.css (.cn-accordion*).
// Every number is one of the style's Tailwind classes: py-4 is 16, py-2.5 is 10, p-4 is 16, pb-2.5 is 10, rounded-md is 8, rounded-lg is 10, rounded-2xl is 18.

export type AccordionValues = {
  /** the whole accordion: rhea `overflow-hidden rounded-2xl border` (a 1 px border, a corner, the items clipped to it) */
  root?: { radius: number }
  /** the trigger: its padding is the class's plus the 1 px transparent border nova and rhea have (`border border-transparent`), so nova's py-2.5 is 11 and 1 on the sides, rhea's p-4 is 17 */
  trigger: { padding: [number, number, number, number]; radius: number }
  /** the focus ring of the trigger: new-york `focus-visible:ring-[3px] ring-ring/50`, nova `focus-visible:ring-3 ring-ring/50` (its `focus-visible:border-ring` is not drawn: gap accordion-trigger-border); rhea has none (the browser's outline stays, shadcn has `outline-none` and no ring) */
  ring?: Color
  /** the answer's padding: new-york and nova pb-4 / pb-2.5 under the text; rhea also px-4 on the panel */
  answer: { padding: [number, number, number, number] }
  /** rhea `data-open:bg-muted/50`: the open item's fill, in core's `open` layer */
  openFill?: Color
}

const newYork: AccordionValues = {
  trigger: { padding: [16, 0, 16, 0], radius: 8 },
  ring: c('ring-50'),
  answer: { padding: [0, 0, 16, 0] },
}
const nova: AccordionValues = {
  trigger: { padding: [11, 1, 11, 1], radius: 10 },
  ring: c('ring-50'),
  answer: { padding: [0, 0, 10, 0] },
}
const rhea: AccordionValues = {
  root: { radius: 18 },
  trigger: { padding: [17, 17, 17, 17], radius: 0 },
  answer: { padding: [0, 16, 16, 16] },
  openFill: c('muted-50'),
}

export const accordionValues: Record<StyleName, AccordionValues> = { 'new-york': newYork, nova, rhea }
