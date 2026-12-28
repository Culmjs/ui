// The page recipe of shadcn.scroll-area, kept apart from build-style-reference.ts as pages-select.ts is.
import type { PageEntry } from './build-style-reference.ts'

const TAGS = Array.from({ length: 50 }, (_, i) => `v1.2.0-beta.${50 - i}`)
const ARTISTS = ['Ornella Binni', 'Tom Byrom', 'Vladimir Malyavko']

const entry = (rtl: boolean, note: string): PageEntry => ({
  note,
  page: (_of, head) => {
    const root = 'relative' // cn-scroll-area has no rule in any style
    // the track and its thumb at the start of the scroll: a vertical one at `side`, or the horizontal one
    const bar = (side: 'left' | 'right' | 'bottom', size: number) => side === 'bottom'
      ? `<div data-slot="scroll-area-scrollbar" class="absolute bottom-0 left-0 flex h-2.5 w-full flex-col p-px border-t border-t-transparent"><div class="bg-border relative flex-1 rounded-full" style="width:${size}px"></div></div>`
      : `<div data-slot="scroll-area-scrollbar" class="absolute top-0 ${side === 'left' ? 'left-0 border-r border-r-transparent' : 'right-0 border-l border-l-transparent'} flex h-full w-2.5 p-px"><div class="bg-border relative flex-1 rounded-full" style="height:${size}px"></div></div>`
    const area = (width: string, inner: string, thumb = '', attrs = '') => `<div data-slot="scroll-area"${attrs} class="${root} ${width} rounded-md border"><div data-slot="scroll-area-viewport" tabindex="0" class="size-full overflow-hidden rounded-[inherit] transition-[color,box-shadow] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1">${inner}</div>${thumb}</div>`
    const sep = '<div data-slot="separator" class="bg-border my-2 h-px w-full shrink-0"></div>'
    const tags = (title: string) => `<div class="p-4"><h4 class="mb-4 text-sm leading-none font-medium">${title}</h4>${TAGS.map((t) => `<div class="text-sm">${t}</div>${sep}`).join('')}</div>`
    const works = `<div class="flex w-max gap-4 p-4">${ARTISTS.map((a) => `<figure class="shrink-0"><div class="overflow-hidden rounded-md"><div class="bg-muted h-[400px] w-[300px]"></div></div><figcaption class="pt-2 text-xs text-muted-foreground">Photo by <span class="font-semibold text-foreground">${a}</span></figcaption></figure>`).join('')}</div>`
    return `${head}
<main>
  <div class="flex flex-col items-start gap-6 p-6">
${rtl
      ? `    ${area('h-72 w-48', tags('العلامات'), bar('left', 42.48), ' dir="rtl"')}`
      : `    ${area('h-72 w-48', tags('Tags'), bar('right', 42.48))}
    ${area('w-[340px] whitespace-nowrap', works, bar('bottom', 117.81))}`}
  </div>
</main>
`
  },
})

export const scrollArea = entry(false, 'Children of the column: 1 the demo (tags, 192 x 288); 2 the horizontal demo (shadcn\'s 384, here 340 so that it fits a 390 px screen) with its pictures as muted boxes (the kit\'s have no address). The track and thumb are written where shadcn\'s script puts them (measured on its page: length = (track - 2) * view / content); New York\'s (Radix) shows under the pointer only; it is written all the same, to hold the kit\'s colour and place to it.')
export const scrollAreaRtl: PageEntry = { ...entry(true, 'One child: the demo as scroll-area-rtl draws it (`dir="rtl"`, Arabic title), the track at the left.'), source: 'scroll-area' }
