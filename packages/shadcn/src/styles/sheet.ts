import type { Hex } from '../palette.ts'
import { OVERLAY } from '../palette.ts'
import type { StyleName } from './index.ts'

// shadcn.sheet: the numbers of each style. new-york is new-york-v4 sheet.tsx at c666d3cf; nova and rhea are bases/base/ui/sheet.tsx with registry/styles/style-<style>.css (.cn-sheet-*).
// Every number is one of the style's Tailwind classes (p-4 is 16, p-6 24, gap-1.5 is 6, gap-0.5 2, sm:max-w-sm is 384, w-3/4 is 75%, translate-x-[2.5rem] is 40).

export type SheetValues = {
  /** the side panels' width from 640 px (`sm:max-w-sm`) */
  maxWidth: number
  /** padding of the header and of the footer (p-4, p-6) and the body's side padding (px-4, px-6) */
  pad: number
  /** the content's gap between header, body and footer (gap-4; rhea has none) */
  gap: number
  /** new-york's body is `flex-1` (the footer, `mt-auto`, follows it to the bottom); nova's and rhea's is a plain div and the footer's `mt-auto` takes the free space: a spacer node that grows stands in for it */
  bodyGrow: boolean
  headerGap: number
  footerGap: number
  /** the demo's body: the gap between the two rows (new-york gap-6, nova's and rhea's FieldGroup) */
  bodyGap: number
  /** the gap between a field's label and its control (new-york `grid gap-3`, nova's Field gap-2, rhea's gap-3): core's `gap` on a field */
  fieldGap: number
  /** the edge: new-york's and nova's own sides are a 1 px `border` colour border; rhea's too (the three styles have `border-l`, `border-t` ...) */
  fg: string
  bg: string
  /** the shadow: shadow-lg (new-york, nova) or shadow-xl (rhea) */
  shadow: 'lg' | 'xl'
  /** the overlay, core's `::backdrop` colour: bg-black/50, /10, /30. Nova and rhea blur it too (backdrop-blur-xs, -sm): gap dialog-backdrop-blur */
  backdrop: Hex
  /** the slide: new-york moves the whole width or height (`slide-in-from-right`) with no fade, in 500 ms and out in 300 ms; nova and rhea move 2.5rem (40 px) and fade, both ways in 200 ms (`duration-200`) */
  slide: 'full' | 'near'
  /** the opening and the closing, in ms: new-york opens in 500 ms and closes in 300 (`duration-500`, `duration-300`); core has one length for both ways, so the kit takes the opening's (gap drawer-close-ms). nova and rhea are 200 both ways */
  ms: number
  title: { size: number; weight: number; lineHeight: number }
  /** the content's own text size: new-york inherits the body's 16, nova and rhea `text-sm` (14) */
  size: number
  /** nova and rhea: `bg-clip-padding`, the fill stops inside the 1 px border (core's `bgClip: 'padding'`), so a translucent dark border lies over the page and not over the fill; false in New York */
  clip: boolean
  /** the close X: new-york draws its own 16 px button (rounded-xs, opacity-70); nova and rhea the ghost icon-sm Button, rhea with bg-secondary */
  close: 'raw' | 'ghost'
  closeBg: string
  closeInset: number
}

const newYork: SheetValues = {
  maxWidth: 384,
  pad: 16,
  gap: 16,
  bodyGrow: true,
  headerGap: 6,
  footerGap: 8,
  bodyGap: 24,
  fieldGap: 12,
  fg: 'foreground',
  bg: 'background',
  shadow: 'lg',
  backdrop: OVERLAY,
  slide: 'full',
  ms: 500,
  title: { size: 16, weight: 600, lineHeight: 1.5 },
  size: 16,
  clip: false,
  close: 'raw',
  closeBg: '',
  closeInset: 16,
}

// nova: .cn-sheet-content bg-popover text-popover-foreground gap-4 text-sm shadow-lg duration-200 ease-in-out; the overlay bg-black/10 backdrop-blur-xs, 150 ms; header gap-0.5 p-4; footer gap-2 p-4; title text-base font-medium; close absolute top-3 right-3
const nova: SheetValues = {
  maxWidth: 384,
  pad: 16,
  gap: 16,
  bodyGrow: false,
  headerGap: 2,
  footerGap: 8,
  bodyGap: 20,
  fieldGap: 8,
  fg: 'popover-foreground',
  bg: 'popover',
  shadow: 'lg',
  backdrop: '#0000001a',
  slide: 'near',
  ms: 200,
  title: { size: 16, weight: 500, lineHeight: 1.5 },
  size: 14,
  clip: true,
  close: 'ghost',
  closeBg: '',
  closeInset: 12,
}

// rhea: no gap on the content, shadow-xl; the overlay bg-black/30 backdrop-blur-sm; header gap-1.5 p-6; footer gap-2 p-6; close absolute top-4 right-4 bg-secondary
const rhea: SheetValues = {
  maxWidth: 384,
  pad: 24,
  gap: 0,
  bodyGrow: false,
  headerGap: 6,
  footerGap: 8,
  bodyGap: 24,
  fieldGap: 12,
  fg: 'popover-foreground',
  bg: 'popover',
  shadow: 'xl',
  backdrop: '#0000004d',
  slide: 'near',
  ms: 200,
  title: { size: 16, weight: 500, lineHeight: 1.5 },
  size: 14,
  clip: true,
  close: 'ghost',
  closeBg: 'secondary',
  closeInset: 16,
}

export const sheetValues: Record<StyleName, SheetValues> = { 'new-york': newYork, nova, rhea }
