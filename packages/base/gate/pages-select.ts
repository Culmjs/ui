// The page recipe of shadcn.select, kept apart from build-style-reference.ts so the lanes that add pages do not edit the same lines.
// Types only are imported from it (no cycle at run time).
import type { PageEntry } from './build-style-reference.ts'

const CHEVRON = (extra: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${extra}" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg>`
const CHECK = (extra: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${extra}" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>`
const FRUITS = ['Apple', 'Banana', 'Blueberry', 'Grapes', 'Pineapple']

const entry = (open: boolean, more = false): PageEntry => ({
  note: `${open ? 'Children of the column, each a `relative` wrapper as wide as the docs\' demo (192 px; new-york 180): 1 Banana chosen and the list open over the trigger (alignItemWithTrigger; new-york\'s item-aligned), Banana\'s row over the trigger\'s words; 2 the same with the list 4 px under the trigger (popper).\n     The popup\'s place is what the popper computes, written as an absolute wrapper (no script): measured on shadcn\'s page, the chosen item\'s middle on the trigger\'s, its left edge 1 px in (new-york 0). No item is highlighted.' : 'Children of the column, each a `relative` wrapper as wide as the docs\' demo (192 px; new-york 180): 1 the trigger with its placeholder; 2 disabled; 3 aria-invalid with its error line; 4 data-size=sm, Banana chosen.'}`,
  page: (of, head, style) => {
    const s = of('select')
    const ny = style === 'new-york'
    const width = ny ? 180 : 192
    const items = ny ? FRUITS : ['Select a fruit', ...FRUITS]
    const chevron = ny ? CHEVRON('size-4 opacity-50') : CHEVRON(s.merge(s.expand('cn-select-trigger-icon'), 'pointer-events-none'))
    const trigger = (value: string | null, attrs = '', size = 'default') =>
      `<button type="button" data-slot="select-trigger" data-size="${size}"${value === null ? ' data-placeholder=""' : ''}${attrs} class="${s.slot('select-trigger')}" style="width:100%"><span data-slot="select-value"${ny ? '' : ` class="${s.slot('select-value')}"`}>${value ?? 'Select a fruit'}</span>${chevron}</button>`
    const check = ny
      ? `<span data-slot="select-item-indicator" class="absolute right-2 flex size-3.5 items-center justify-center">${CHECK('size-4')}</span>`
      : `<span data-slot="select-item-indicator" class="${s.merge(s.expand('cn-select-item-indicator'))}">${CHECK('pointer-events-none')}</span>`
    const item = (words: string, chosen: string) =>
      `<div data-slot="select-item" role="option" class="${s.slot('select-item')}">${ny ? `${words === chosen ? check : ''}<span>${words}</span>` : `<span class="${s.merge(s.expand('cn-select-item-text'), 'shrink-0 whitespace-nowrap')}">${words}</span>${words === chosen ? check : ''}`}</div>`
    const group = (chosen: string, heading = 'Fruits', words = items) => `<div data-slot="select-group" role="group"${ny ? '' : ` class="${s.slot('select-group')}"`}><div data-slot="select-label" class="${s.slot('select-label')}">${heading}</div>${words.map((w) => item(w, chosen)).join('')}</div>`
    // the item's middle on the trigger's: the list's top = (trigger - item) / 2 - the item's top in the list
    const [h, row, label, edge] = ny ? [36, 32, 28, 5] : style === 'nova' ? [32, 28, 24, 4] : [32, 32, 24, 4]
    const separator = `<div data-slot="select-separator" class="${s.slot('select-separator')}"></div>`
    const groups = group('', 'Fruits', ['Apple', 'Banana', 'Blueberry']) + separator + group('', 'Vegetables', ['Carrot', 'Broccoli', 'Spinach'])
    const content = (popper: boolean, chosen = 'Banana', inner = group(chosen)) => {
      const top = (h - row) / 2 - (edge + label + items.indexOf(chosen) * row)
      const at = popper ? `top:${h + 4}px;left:0` : `top:${top}px;left:${ny ? 0 : 1}px`
      const cls = ny ? s.slot('select-content', undefined, { 'position === "popper"': false }) : s.slot('select-content')
      return `<div class="absolute isolate z-50" style="${at};width:${width}px"><div data-slot="select-content" role="listbox" data-open data-side="${popper ? 'bottom' : 'none'}" class="${cls}" style="width:100%">${ny ? `<div class="p-1">${inner}</div>` : inner}</div></div>`
    }
    const cell = (inner: string, margin = '') => `    <div class="relative" style="width:${width}px${margin}">${inner}</div>`
    const main = (cells: string[]) => `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${cells.join('\n')}
  </div>
</main>
`
    if (!open) return main([cell(trigger(null)), cell(trigger(null, ' disabled')), cell(`${trigger(null, ' aria-invalid="true"')}<p class="mt-2 text-sm text-destructive">Please select a fruit.</p>`), cell(trigger('Banana', '', 'sm'))])
    // the groups under their trigger, and nothing chosen over it: a page of their own, four such cells do not fit a 900 px window
    if (more) return main([cell(trigger(null) + content(true, '', groups), ';margin:120px 0 220px'), ...(ny ? [] : [cell(trigger(null) + content(false, 'Select a fruit'), ';margin:120px 0 220px')])])
    // 120 px above and 90 below, so an open list covers no other cell
    return main([cell(trigger('Banana') + content(false), ';margin:120px 0 90px'), cell(trigger('Banana') + content(true), ';margin:120px 0 90px')])
  },
})

export const select = entry(false)
export const selectOpen: PageEntry = { ...entry(true), source: 'select' }
export const selectLists: PageEntry = { ...entry(true, true), source: 'select' }
