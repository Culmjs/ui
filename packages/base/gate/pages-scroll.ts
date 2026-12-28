// The page recipe of shadcn.scroll-area, kept apart from build-style-reference.ts as pages-select.ts is.
import type { PageEntry } from './build-style-reference.ts'

const TAGS = Array.from({ length: 50 }, (_, i) => `v1.2.0-beta.${50 - i}`)
const ARTISTS = ['Ornella Binni', 'Tom Byrom', 'Vladimir Malyavko']

export const scrollArea: PageEntry = {
  note: 'Children of the column: 1 the demo (tags, 192 x 288); 2 the horizontal demo (shadcn\'s 384, here 340 so that it fits a 390 px screen) with its pictures as muted boxes (the kit\'s have no address). No scrollbar: shadcn\'s is drawn by script (gap scroll-area-thumb).',
  page: (_of, head) => {
    const root = 'relative' // cn-scroll-area has no rule in any style
    const area = (width: string, inner: string) => `<div data-slot="scroll-area" class="${root} ${width} rounded-md border"><div data-slot="scroll-area-viewport" class="size-full overflow-hidden rounded-[inherit] transition-[color,box-shadow] outline-none">${inner}</div></div>`
    const sep = '<div data-slot="separator" class="bg-border my-2 h-px w-full shrink-0"></div>'
    const tags = `<div class="p-4"><h4 class="mb-4 text-sm leading-none font-medium">Tags</h4>${TAGS.map((t) => `<div class="text-sm">${t}</div>${sep}`).join('')}</div>`
    const works = `<div class="flex w-max gap-4 p-4">${ARTISTS.map((a) => `<figure class="shrink-0"><div class="overflow-hidden rounded-md"><div class="bg-muted h-[400px] w-[300px]"></div></div><figcaption class="pt-2 text-xs text-muted-foreground">Photo by <span class="font-semibold text-foreground">${a}</span></figcaption></figure>`).join('')}</div>`
    return `${head}
<main>
  <div class="flex flex-col items-start gap-6 p-6">
    ${area('h-72 w-48 overflow-hidden', tags)}
    ${area('w-[340px] overflow-hidden whitespace-nowrap', works)}
  </div>
</main>
`
  },
}
