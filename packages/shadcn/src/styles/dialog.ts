import type { Hex } from '../palette.ts'
import { OVERLAY } from '../palette.ts'
import type { StyleName } from './index.ts'

// shadcn.dialog and shadcn.alert-dialog: the numbers of each style. new-york is new-york-v4 dialog.tsx and alert-dialog.tsx at c666d3cf; nova and rhea are bases/base/ui/dialog.tsx and alert-dialog.tsx with registry/styles/style-<style>.css (.cn-dialog-*, .cn-alert-dialog-*).
// Every number is one of the style's Tailwind classes (p-6 is 24, p-4 16, gap-1.5 is 6, rounded-xl is 14, sm:max-w-sm is 384, sm:max-w-md 448, sm:max-w-lg 512, max-w-xs 320).

type Run = { size: number; weight: number; lineHeight: number }

export type DialogValues = {
  /** the content's width from 640 px (sm:max-w-*) */
  width: number
  pad: number
  gap: number
  radius: number
  /** the edge: new-york's is a 1 px border (the palette's `border`) and shadow-lg; nova's and rhea's is a 1 px shadow ring of the palette colour `ring` (ring-foreground/10, rhea /5 and dark /10), and rhea adds shadow-xl */
  edge: 'border' | 'ring'
  ring: string
  /** the shadow after the ring: new-york's is the palette's shadow-lg; rhea's is Tailwind's shadow-xl */
  shadow: 'lg' | 'xl' | 'none'
  /** the overlay, which core paints as the dialog's `::backdrop`: bg-black/50 (new-york), /10 (nova), /30 (rhea). Nova's and rhea's overlays also blur (backdrop-blur-xs, -sm): gap dialog-backdrop-blur */
  backdrop: Hex
  /** the opening and closing, in ms (duration-200; duration-100) */
  ms: number
  /** the header's gap, and whether it is centred on a phone (new-york only: text-center sm:text-left) */
  headerGap: number
  headerCentre: boolean
  title: Run
  /** the footer: new-york and rhea a plain row, nova a band (bg-muted/50, -mx-4 -mb-4, rounded-b-xl, border-t, p-4) */
  footer: 'plain' | 'band'
  /** the close X: new-york draws its own 16 px button (rounded-xs, opacity-70); nova and rhea the ghost icon-sm Button, rhea with bg-secondary */
  close: 'raw' | 'ghost'
  closeBg: string
  closeInset: number
  /** the demo's body: the gap between the two fields (new-york `gap-4` rows; the style's FieldGroup gap) */
  bodyGap: number
  /** the gap between a field's label and its control (new-york `grid gap-3`, nova's Field gap-2, rhea's gap-3): core's `gap` on a field */
  fieldGap: number
  /** the text colours of the content */
  fg: string
  bg: string
}

const newYork: DialogValues = {
  width: 512,
  pad: 24,
  gap: 16,
  radius: 10,
  edge: 'border',
  ring: '',
  shadow: 'lg',
  backdrop: OVERLAY,
  ms: 200,
  headerGap: 8,
  headerCentre: true,
  title: { size: 18, weight: 600, lineHeight: 1 },
  footer: 'plain',
  close: 'raw',
  closeBg: '',
  closeInset: 16,
  bodyGap: 16,
  fieldGap: 12,
  fg: 'foreground',
  bg: 'background',
}

// nova: .cn-dialog-content bg-popover text-popover-foreground ring-foreground/10 grid gap-4 rounded-xl p-4 text-sm ring-1 duration-100 sm:max-w-sm; the overlay bg-black/10 backdrop-blur-xs; the header gap-2; the footer a band; the close absolute top-2 right-2
const nova: DialogValues = {
  width: 384,
  pad: 16,
  gap: 16,
  radius: 14,
  edge: 'ring',
  ring: 'card-ring',
  shadow: 'none',
  backdrop: '#0000001a',
  ms: 100,
  headerGap: 8,
  headerCentre: false,
  title: { size: 16, weight: 500, lineHeight: 1 },
  footer: 'band',
  close: 'ghost',
  closeBg: '',
  closeInset: 8,
  bodyGap: 20,
  fieldGap: 8,
  fg: 'popover-foreground',
  bg: 'popover',
}

// rhea: gap-6 rounded-[min(var(--radius-4xl),24px)] p-6 shadow-xl ring-foreground/5 dark:ring-foreground/10 sm:max-w-md; the overlay bg-black/30 backdrop-blur-sm; the header gap-1.5; the footer gap-2; the close absolute top-4 right-4 bg-secondary
const rhea: DialogValues = {
  width: 448,
  pad: 24,
  gap: 24,
  radius: 24,
  edge: 'ring',
  ring: 'card-ring-rhea',
  shadow: 'xl',
  backdrop: '#0000004d',
  ms: 100,
  headerGap: 6,
  headerCentre: false,
  title: { size: 16, weight: 500, lineHeight: 1 },
  footer: 'plain',
  close: 'ghost',
  closeBg: 'secondary',
  closeInset: 16,
  bodyGap: 24,
  fieldGap: 12,
  fg: 'popover-foreground',
  bg: 'popover',
}

export const dialogValues: Record<StyleName, DialogValues> = { 'new-york': newYork, nova, rhea }

export type AlertDialogValues = {
  /** the content's width from 640 px (default size: sm:max-w-lg, -sm, -md); size sm is max-w-xs (320) */
  width: number
  /** below 640 px the content is `w-full max-w-xs` (nova, rhea), where new-york's is max-w-[calc(100%-2rem)]: 0 is no such rule */
  phoneWidth: number
  /** the header's gap beside the media (gap-x-6, -x-4) */
  headerGap: number
  /** the media: its side, corner and icon (new-york size-16 rounded-md, nova size-10 rounded-md, rhea size-16 rounded-full) */
  media: { size: number; radius: number; icon: number }
  title: Run
  /** size sm's Continue has one more pixel of padding a side where the outline Cancel has a border and the action has none (new-york); in nova and rhea every button has the border */
  smPad: boolean
}

const alertNewYork: AlertDialogValues = {
  width: 512,
  phoneWidth: 0,
  headerGap: 24,
  media: { size: 64, radius: 8, icon: 32 },
  title: { size: 18, weight: 600, lineHeight: 28 / 18 },
  smPad: true,
}
const alertNova: AlertDialogValues = {
  width: 384,
  phoneWidth: 320,
  headerGap: 16,
  media: { size: 40, radius: 8, icon: 24 },
  title: { size: 16, weight: 500, lineHeight: 1.5 },
  smPad: false,
}
const alertRhea: AlertDialogValues = {
  width: 448,
  phoneWidth: 320,
  headerGap: 24,
  media: { size: 64, radius: 32, icon: 32 },
  title: { size: 18, weight: 500, lineHeight: 28 / 18 },
  smPad: false,
}

export const alertDialogValues: Record<StyleName, AlertDialogValues> = { 'new-york': alertNewYork, nova: alertNova, rhea: alertRhea }
