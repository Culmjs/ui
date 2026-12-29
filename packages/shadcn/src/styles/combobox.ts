import type { StyleName } from './index.ts'

// shadcn.combobox: new-york is the docs demo at c666d3cf (a Popover holding a Command, `w-[200px]`); nova and rhea are style-*.css `.cn-combobox-content` (`rounded-lg` / `rounded-2xl`, ring, shadow-md / shadow-lg), `-item` (`rounded-md py-1 pl-1.5` / `rounded-xl py-1.5 pl-2 min-h-7`, `pr-8` for the check) and the input group around the input.
export type ComboboxValues = {
  width: number
  /** a control that is typed in: Base UI's input group takes the input's own width in nova and rhea */
  typed: number
  /** the closed control: the input group's in nova and rhea, the outline button's in New York */
  h: number
  radius: number
  bg: string
  border: string
  popup: { radius: number; shadow: 'md' | 'lg' }
  item: { radius: number; py: number; pl: number; minH: number }
}

export const comboboxValues: Record<StyleName, ComboboxValues> = {
  'new-york': { width: 200, typed: 200, h: 36, radius: 8, bg: 'background', border: 'input', popup: { radius: 8, shadow: 'md' }, item: { radius: 6, py: 6, pl: 8, minH: 0 } },
  nova: { width: 256, typed: 216, h: 32, radius: 10, bg: 'background', border: 'input', popup: { radius: 10, shadow: 'md' }, item: { radius: 8, py: 4, pl: 6, minH: 0 } },
  rhea: { width: 256, typed: 216, h: 32, radius: 16, bg: 'input-50', border: '', popup: { radius: 18, shadow: 'lg' }, item: { radius: 14, py: 6, pl: 8, minH: 28 } },
}
