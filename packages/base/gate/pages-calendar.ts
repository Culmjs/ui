// The page recipe of shadcn.calendar. ui/calendar.tsx writes its classes as a `classNames` object the reader does not take, so they are hand-copied here, part by part, from the pin
// (bases/base/ui/calendar.tsx with the .cn-calendar rules of each style's css; new-york-v4/ui/calendar.tsx), in the markup react-day-picker draws. Nova's `.cn-calendar-dropdown-root` and
// `.cn-calendar-caption-label` rules are left out: shadcn's live Nova page draws neither (read 2026-12-28).
import type { Classes, PageStyle } from './build-style-reference.ts'
import { svg } from './pages-n5.ts'

type Of = (component: string) => Classes
type Entry = { note: string; from: string; source: string; page: (of: Of, head: string, style: PageStyle) => string }

const day = (y: number, m: number, d: number) => new Date(y, m, d, 12)
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DOWN = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="size-4"><path d="m6 9 6 6 6-6"/></svg>'
const LEFT = DOWN.replace('m6 9 6 6 6-6', 'm15 18-6-6 6-6')
const RIGHT = DOWN.replace('m6 9 6 6 6-6', 'm9 18 6-6-6-6')

type Shot = { month: [number, number]; months?: 1 | 2; range?: [string, string]; on?: string; today?: string; booked?: [string, string]; dropdown?: 'short' | 'long'; numbers?: boolean; price?: boolean; cell?: string; frame: 'border' | 'card' }
const SHOTS: Shot[] = [
  { month: [2026, 0], on: '2026-01-12', dropdown: 'short', frame: 'border' },
  { month: [2026, 0], months: 2, range: ['2026-01-12', '2026-02-11'], frame: 'border' },
  { month: [2026, 0], on: '2026-01-06', booked: ['2026-01-12', '2026-01-26'], today: '2026-01-28', frame: 'card' },
  { month: [2025, 11], range: ['2025-12-08', '2025-12-18'], price: true, cell: '[--cell-size:--spacing(12)]', dropdown: 'long', frame: 'card' },
  { month: [2026, 0], on: '2026-01-12', numbers: true, frame: 'card' },
]

function calendar(of: Of, style: PageStyle, s: Shot): string {
  const ny = style === 'new-york'
  const b = of('button')
  const x = (c: string) => b.expand(c)
  const soft = ny ? 'accent' : 'muted'
  const radius = ny ? 'rounded-md' : 'rounded-(--cell-radius)'
  const root = ny ? 'p-3 [--cell-size:--spacing(8)]' : { nova: 'p-2 [--cell-radius:var(--radius-md)] [--cell-size:--spacing(7)]', rhea: 'p-3 [--cell-radius:var(--radius-2xl)] [--cell-size:--spacing(8)]' }[style as 'nova' | 'rhea']
  const nav = b.merge(b.variant('ghost', 'default'), 'size-(--cell-size) p-0 select-none')
  const dropRoot = ny ? 'relative rounded-md border border-input shadow-xs' : style === 'rhea' ? 'relative rounded-(--cell-radius) border border-transparent' : 'relative rounded-(--cell-radius)'
  const dropLabel = ny ? 'flex h-8 items-center gap-1 rounded-md pr-1 pl-2 text-sm' : `flex items-center gap-1 rounded-(--cell-radius) text-sm${style === 'rhea' ? ' h-8 pr-2 pl-3' : ''}`
  const dayButton = (extra: string) =>
    b.merge(
      b.variant('ghost', 'icon'),
      x(
        ny
          ? 'flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 leading-none font-normal dark:hover:text-accent-foreground [&>span]:text-xs [&>span]:opacity-70 data-[range-end=true]:rounded-md data-[range-end=true]:bg-primary data-[range-end=true]:text-primary-foreground data-[range-middle=true]:rounded-none data-[range-middle=true]:bg-accent data-[range-middle=true]:text-accent-foreground data-[range-start=true]:rounded-md data-[range-start=true]:bg-primary data-[range-start=true]:text-primary-foreground data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground'
          : 'relative isolate z-10 flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 border-0 leading-none font-normal data-[range-end=true]:rounded-(--cell-radius) data-[range-end=true]:bg-primary data-[range-end=true]:text-primary-foreground data-[range-middle=true]:rounded-none data-[range-middle=true]:bg-muted data-[range-middle=true]:text-foreground data-[range-start=true]:rounded-(--cell-radius) data-[range-start=true]:bg-primary data-[range-start=true]:text-primary-foreground data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground dark:hover:text-foreground [&>span]:text-xs [&>span]:opacity-70',
      ),
      extra,
    )
  const count = s.months ?? 1
  const months = Array.from({ length: count }, (_, i) => {
    const start = day(s.month[0], s.month[1] + i, 1)
    const first = day(start.getFullYear(), start.getMonth(), 1 - start.getDay())
    const length = day(start.getFullYear(), start.getMonth() + 1, 0).getDate()
    const weeks = Math.ceil((start.getDay() + length) / 7)
    const arrow = (at: number, side: string, icon: string) => (i === at ? `<button type="button" data-slot="button" class="${nav}" style="position:absolute;top:0;${side}:0">${icon}</button>` : '')
    const pill = (words: string) => `<span class="${dropRoot}"><span class="font-medium select-none ${dropLabel}" style="line-height:20px">${words} ${DOWN.replace('class="size-4"', 'class="size-3.5 text-muted-foreground"')}</span></span>`
    const month = MONTHS[start.getMonth()]
    const caption = s.dropdown
      ? `<div class="flex h-(--cell-size) w-full items-center justify-center gap-1.5 text-sm font-medium">${pill(s.dropdown === 'long' ? month : month.slice(0, 3))}${pill(String(start.getFullYear()))}</div>`
      : `<span class="font-medium select-none text-sm">${month} ${start.getFullYear()}</span>`
    const head = `<tr class="flex">${s.numbers ? '<th class="w-(--cell-size) select-none"></th>' : ''}${['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((h) => `<th class="flex-1 ${radius} text-[0.8rem] font-normal text-muted-foreground select-none">${h}</th>`).join('')}</tr>`
    const rows = Array.from({ length: weeks }, (_, w) => {
      const cells = Array.from({ length: 7 }, (_, k) => {
        const d = day(first.getFullYear(), first.getMonth(), first.getDate() + w * 7 + k)
        const at = iso(d)
        const outside = d.getMonth() !== start.getMonth()
        const gone = outside && count > 1
        const booked = !!s.booked && at >= s.booked[0] && at <= s.booked[1]
        const from = s.range?.[0] === at && !gone
        const to = s.range?.[1] === at && !gone
        const mid = !!s.range && at > s.range[0] && at < s.range[1] && !gone
        const on = s.on === at
        const today = s.today === at
        let td = `group/day relative aspect-square h-full w-full p-0 text-center select-none ${ny ? '' : 'rounded-(--cell-radius)'} [&:last-child[data-selected=true]_button]:${ny ? 'rounded-r-md' : 'rounded-r-(--cell-radius)'} ${s.numbers ? '[&:nth-child(2)[data-selected=true]_button]' : '[&:first-child[data-selected=true]_button]'}:${ny ? 'rounded-l-md' : 'rounded-l-(--cell-radius)'}`
        if (from) td += ny ? ' rounded-l-md bg-accent' : ' relative isolate z-0 rounded-l-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:right-0 after:w-4 after:bg-muted'
        if (to) td += ny ? ' rounded-r-md bg-accent' : ' relative isolate z-0 rounded-r-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:left-0 after:w-4 after:bg-muted'
        if (mid) td += ' rounded-none'
        if (today) td = b.merge(td, ny ? `rounded-md bg-accent text-accent-foreground data-[selected=true]:rounded-none` : `rounded-(--cell-radius) bg-muted text-foreground data-[selected=true]:rounded-none`)
        if (outside) td += ' text-muted-foreground aria-selected:text-muted-foreground'
        if (booked) td = b.merge(td, 'text-muted-foreground opacity-50 opacity-100')
        if (gone) td += ' invisible'
        const selected = from || to || mid || on
        const data = [on && 'data-selected-single="true"', from && 'data-range-start="true"', to && 'data-range-end="true"', mid && 'data-range-middle="true"'].filter(Boolean).join(' ')
        const price = s.price && !outside ? `<span>${d.getDay() % 6 === 0 ? '$120' : '$100'}</span>` : ''
        return `<td class="${td}" data-selected="${selected}"><button type="button" data-slot="button" class="${dayButton(booked ? 'line-through' : '')}" ${data}${booked ? ' disabled' : ''}>${d.getDate()}${price}</button></td>`
      })
      // getWeek: the week that holds 1 January is week 1
      const number = s.numbers ? `<td class="text-[0.8rem] text-muted-foreground select-none"><div class="flex size-(--cell-size) items-center justify-center text-center">${w + 1}</div></td>` : ''
      return `<tr class="mt-2 flex w-full">${number}${cells.join('')}</tr>`
    })
    return `<div class="flex w-full flex-col gap-4"><div class="flex h-(--cell-size) w-full items-center justify-center px-(--cell-size) relative">${arrow(0, 'left', LEFT)}${caption}${arrow(count - 1, 'right', RIGHT)}</div><table class="w-full border-collapse"><thead>${head}</thead><tbody>${rows.join('')}</tbody></table></div>`
  })
  // two months are side by side from 768 up and one over the other below it
  const body = `<div class="group/calendar bg-background w-fit ${root}${s.cell ? ` ${s.cell}` : ''}${s.frame === 'border' ? (ny ? ' rounded-md border shadow-sm' : ' rounded-lg border') : ' bg-transparent'}"><div class="relative flex flex-col gap-4 md:flex-row">${months.join('')}</div></div>`
  if (s.frame === 'border') return body
  const card = of('card')
  return `<div class="${card.merge(card.slot('card'), 'w-fit p-0')}">${body}</div>`
}

export const calendarPage: Entry = {
  note: 'Children of a column: 1 dropdown captions with a chosen day, 2 a range over two months, 3 booked days and today in a card, 4 the custom cell size with prices in a card, 5 week numbers in a card.',
  from: "shadcn-ui/ui apps/v4/registry ui/calendar.tsx and ui/button.tsx at c666d3cf934de461faf5ebfb24717cf06ab3bbd5: the class strings of the calendar's parts hand-copied, with the style's .cn-calendar rules.",
  source: 'button',
  page: (of, head, style) => `${head}
<main>
  <div class="flex flex-col items-start gap-6 p-6">
${SHOTS.map((s) => `    ${calendar(of, style, s)}`).join('\n')}
  </div>
</main>
`,
}
