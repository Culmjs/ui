import type { StyleName } from './index.ts'

// shadcn.command: new-york is new-york-v4 ui/command.tsx at c666d3cf (content `rounded-md bg-popover`, the demo's `rounded-lg border shadow-md md:min-w-[450px]`; input row `h-9 gap-2 border-b px-3`; list `max-h-[300px]`; group `p-1`, heading `px-2 py-1.5 text-xs font-medium text-muted-foreground`; item `gap-2 rounded-sm px-2 py-1.5 text-sm`, selected `bg-accent`; separator `-mx-1 h-px bg-border`; shortcut `ml-auto text-xs tracking-widest`; empty `py-6 text-center text-sm`).
// nova (style-nova.css .cn-command*): `rounded-xl p-1`; the input group `h-8 rounded-lg bg-input/30 border-input/30` in `p-1 pb-0`; list `max-h-72`; item `rounded-sm px-2 py-1.5`, selected `bg-muted text-foreground`; in a dialog `rounded-lg`. rhea: `rounded-3xl p-1`; input `bg-input/50 h-8`; item `min-h-7 rounded-xl`, in a dialog `rounded-2xl`; separator `bg-border/50 my-1`.
export type CommandValues = {
  /** the inline command's max width: New York's demo is `md:min-w-[450px]`, nova's and rhea's `max-w-sm` */
  width: number
  radius: number
  pad: number
  /** a 1 px border and shadow-md (New York's demo), or the card's ring round it (nova, rhea) */
  edge: 'border' | 'ring' | 'ring-rhea'
  /** `row`: New York's row with a line under it; `group`: the input group's filled box */
  input: 'row' | 'group'
  inputRadius: number
  inputBg: string
  inputBorder: boolean
  list: number
  item: { radius: number; dialogRadius: number; minH: number; py: number }
  /** the selected item's fill and text, and whether its shortcut takes the text's colour */
  selected: { bg: string; fg: string; shortcut: boolean }
  iconMuted: boolean
  sep: { colour: string; my: number }
  dialog: { width: number; radius: number; close: boolean; inputH: number; icon: number; itemPy: number }
}

const newYork: CommandValues = { width: 450, radius: 10, pad: 0, edge: 'border', input: 'row', inputRadius: 0, inputBg: '', inputBorder: false, list: 300, item: { radius: 6, dialogRadius: 6, minH: 0, py: 6 }, selected: { bg: 'accent', fg: 'accent-foreground', shortcut: false }, iconMuted: true, sep: { colour: 'border', my: 0 }, dialog: { width: 512, radius: 10, close: true, inputH: 48, icon: 16, itemPy: 12 } }
const nova: CommandValues = { width: 384, radius: 14, pad: 4, edge: 'ring', input: 'group', inputRadius: 10, inputBg: 'input-30', inputBorder: true, list: 288, item: { radius: 6, dialogRadius: 10, minH: 0, py: 6 }, selected: { bg: 'muted', fg: 'foreground', shortcut: true }, iconMuted: false, sep: { colour: 'border', my: 0 }, dialog: { width: 384, radius: 14, close: false, inputH: 32, icon: 16, itemPy: 6 } }
const rhea: CommandValues = { ...nova, radius: 24, edge: 'ring-rhea', inputRadius: 18, inputBg: 'input-50', inputBorder: false, item: { radius: 14, dialogRadius: 18, minH: 28, py: 6 }, sep: { colour: 'border', my: 4 }, dialog: { ...nova.dialog, width: 448, radius: 22 } }

export const commandValues: Record<StyleName, CommandValues> = { 'new-york': newYork, nova, rhea }
