// The page recipe of shadcn.date-picker: the triggers of shadcn's date picker examples, each the Button of the style with the example's own classes (read from the live page,
// bases/base date-picker-*.tsx, 2026-12-29). The panel under a trigger is shadcn.calendar's month in a popover, which their own pages gate.
import type { Classes, PageStyle } from './build-style-reference.ts'

type Of = (component: string) => Classes
type Entry = { note: string; from: string; source: string; page: (of: Of, head: string, style: PageStyle) => string }

const svg = (name: string, inner: string, attrs: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="lucide lucide-${name}"${attrs}>${inner}</svg>`
const CHEVRON = svg('chevron-down', '<path d="m6 9 6 6 6-6"/>', ' data-icon="inline-end"')
const CALENDAR = svg('calendar', '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>', '')
const EMPTY = 'font-normal data-[empty=true]:text-muted-foreground'

export const datePickerPage: Entry = {
  note: 'Children of a column, each before a day is chosen: 1 the demo, 2 basic, 3 date of birth, 4 right to left, 5 a range with its days chosen, 6 the presets (New York’s is the demo’s trigger), 7 the time example’s button.',
  from: "shadcn-ui/ui apps/v4/registry ui/button.tsx at c666d3cf934de461faf5ebfb24717cf06ab3bbd5, with the classes of the date picker examples' triggers hand-copied.",
  source: 'button',
  page: (of, head, style) => {
    const b = of('button')
    const ny = style === 'new-york'
    const trigger = (classes: string, inner: string, attrs = '') => `<button type="button" data-slot="button" aria-haspopup="dialog"${attrs} class="${b.merge(b.variant('outline', 'default'), classes)}">${inner}</button>`
    return `${head}
<main>
  <div class="flex flex-col items-start gap-6 p-6">
    ${ny ? trigger('w-[240px] justify-start text-left font-normal text-muted-foreground', `${CALENDAR}<span>Pick a date</span>`) : trigger(`w-[212px] justify-between text-left ${EMPTY}`, `<span>Pick a date</span>${CHEVRON}`, ' data-empty="true"')}
    ${trigger('w-44 justify-start font-normal', 'Pick a date')}
    ${trigger('w-44 justify-start font-normal', 'Select date')}
    ${trigger(`w-[212px] justify-between text-left ${EMPTY}`, `<span>اختر تاريخًا</span>${CHEVRON}`, ' data-empty="true" dir="rtl"')
      // the rtl example's Button pads by the logical side
      .replace(':pr-2', ':pe-2')}
    ${ny ? trigger('w-[300px] justify-start text-left font-normal', `${CALENDAR}Jan 20, 2022 - Feb 09, 2022`) : trigger('w-60 justify-start font-normal', `${CALENDAR}Jan 20, 2026 - Feb 09, 2026`)}
    ${ny ? trigger('w-[240px] justify-start text-left font-normal text-muted-foreground', `${CALENDAR}<span>Pick a date</span>`) : trigger(`w-60 justify-start ${EMPTY}`, `${CALENDAR}<span>Pick a date</span>`, ' data-empty="true"')}
    ${trigger('w-[185px] justify-between font-normal', `Select date${CHEVRON}`)}
  </div>
</main>
`
  },
}
