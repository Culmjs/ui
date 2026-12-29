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

type Shot = { month: [number, number]; months?: 1 | 2; range?: [string, string]; on?: string; today?: string; booked?: [string, string]; dropdown?: 'short' | 'long'; numbers?: boolean; price?: boolean; cell?: string; frame: 'border' | 'card'; rtl?: 'ar' | 'fa'; footer?: 'presets' | 'time'; fixed?: boolean }
const SHOTS: Shot[] = [
  { month: [2026, 0], on: '2026-01-12', dropdown: 'short', frame: 'border' },
  { month: [2026, 0], months: 2, range: ['2026-01-12', '2026-02-11'], frame: 'border' },
  { month: [2026, 0], on: '2026-01-06', booked: ['2026-01-12', '2026-01-26'], today: '2026-01-28', frame: 'card' },
  { month: [2025, 11], range: ['2025-12-08', '2025-12-18'], price: true, cell: '[--cell-size:--spacing(10)] md:[--cell-size:--spacing(12)]', dropdown: 'long', frame: 'card' },
  { month: [2026, 0], on: '2026-01-12', numbers: true, frame: 'card' },
  // the docs' rtl example (Arabic, size-9 cells) and hijri (react-day-picker/persian, size-8 cells), read from the live page 2026-12-28
  { month: [2026, 0], on: '2026-01-12', dropdown: 'long', cell: '[--cell-size:--spacing(9)]', frame: 'border', rtl: 'ar' },
  { month: [2025, 5], on: '2025-06-12', cell: '[--cell-size:--spacing(8)]', frame: 'border', rtl: 'fa' },
  { month: [2026, 1], on: '2026-02-12', cell: '[--cell-size:--spacing(9.5)]', fixed: true, frame: 'card', footer: 'presets' },
  { month: [2026, 0], on: '2026-01-12', frame: 'card', footer: 'time' },
]

const CLOCK = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="size-4 text-muted-foreground"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4-2"/></svg>'
const ARABIC = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت']
const fa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d])

// the value as words, not an input: a native field spaces its digits its own way, and the kit draws words until its module puts the field there
function fields(of: Of, ny: boolean): string {
  const f = of('field')
  const g = of('input-group')
  const field = (label: string, value: string) =>
    `<div role="group" class="${f.cva('fieldVariants', { orientation: 'vertical' })}"><label class="${of('label').merge(of('label').slot('label'), f.slot('field-label', 0))}">${label}</label><div data-slot="input-group" role="group" class="${g.slot('input-group')}"><span data-slot="input-group-control" class="${g.merge(g.slot('input-group-control', 0), `flex items-center ${ny ? 'pl-2' : 'pl-1.5'} text-base md:text-sm`)}">${value}</span><div data-align="inline-start" class="${g.cva('inputGroupAddonVariants', { align: 'inline-start' })}">${CLOCK}</div></div></div>`
  return `<div class="${f.slot('field-group')}">${field('Start Time', '10:30:00 AM')}${field('End Time', '12:30:00 PM')}</div>`
}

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
    const persian = s.rtl === 'fa'
    // Khordad 1404: from 22 May 2025, 31 days, the week from Saturday
    const start = persian ? day(2025, 4, 22) : day(s.month[0], s.month[1] + i, 1)
    const length = persian ? 31 : day(start.getFullYear(), start.getMonth() + 1, 0).getDate()
    const lead = persian ? (start.getDay() + 1) % 7 : start.getDay()
    const first = day(start.getFullYear(), start.getMonth(), start.getDate() - lead)
    const weeks = s.fixed ? 6 : Math.ceil((lead + length) / 7)
    /** the day of the month, in the calendar drawn: Ordibehesht and Khordad both have 31 */
    const words = (d: Date) => {
      if (!persian) return String(d.getDate())
      const at = Math.round((d.getTime() - start.getTime()) / 864e5)
      return fa(at < 0 ? 31 + at + 1 : at >= 31 ? at - 30 : at + 1)
    }
    const pill = (words: string) => `<span class="${dropRoot}"><span class="font-medium select-none ${dropLabel}" style="line-height:20px">${words} ${DOWN.replace('class="size-4"', 'class="size-3.5 text-muted-foreground"')}</span></span>`
    const month = s.rtl === 'ar' ? 'يناير' : MONTHS[start.getMonth()]
    const year = String(start.getFullYear())
    const caption = s.dropdown
      ? `<div class="flex h-(--cell-size) w-full items-center justify-center gap-1.5 text-sm font-medium">${pill(s.dropdown === 'long' ? month : month.slice(0, 3))}${pill(year)}</div>`
      : `<span class="font-medium select-none text-sm">${persian ? 'خرداد ۱۴۰۴' : `${month} ${year}`}</span>`
    const head = `<tr class="flex">${s.numbers ? '<th class="w-(--cell-size) select-none"></th>' : ''}${(persian ? ['ش', '۱ش', '۲ش', '۳ش', '۴ش', '۵ش', 'ج'] : s.rtl === 'ar' ? ARABIC : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']).map((h) => `<th class="flex-1 ${radius} text-[0.8rem] font-normal text-muted-foreground select-none">${h}</th>`).join('')}</tr>`
    const rows = Array.from({ length: weeks }, (_, w) => {
      const cells = Array.from({ length: 7 }, (_, k) => {
        const d = day(first.getFullYear(), first.getMonth(), first.getDate() + w * 7 + k)
        const at = iso(d)
        const outside = persian ? d < start || Math.round((d.getTime() - start.getTime()) / 864e5) >= 31 : d.getMonth() !== start.getMonth()
        const booked = !!s.booked && at >= s.booked[0] && at <= s.booked[1]
        const from = s.range?.[0] === at
        const to = s.range?.[1] === at
        const mid = !!s.range && at > s.range[0] && at < s.range[1]
        const on = s.on === at
        const today = s.today === at
        let td = `group/day relative aspect-square h-full w-full p-0 text-center select-none ${ny ? '' : 'rounded-(--cell-radius)'} [&:last-child[data-selected=true]_button]:${ny ? 'rounded-r-md' : 'rounded-r-(--cell-radius)'} ${s.numbers ? '[&:nth-child(2)[data-selected=true]_button]' : '[&:first-child[data-selected=true]_button]'}:${ny ? 'rounded-l-md' : 'rounded-l-(--cell-radius)'}`
        if (from) td += ny ? ' rounded-l-md bg-accent' : ' relative isolate z-0 rounded-l-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:right-0 after:w-4 after:bg-muted'
        if (to) td += ny ? ' rounded-r-md bg-accent' : ' relative isolate z-0 rounded-r-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:left-0 after:w-4 after:bg-muted'
        if (mid) td += ' rounded-none'
        if (today) td = b.merge(td, ny ? `rounded-md bg-accent text-accent-foreground data-[selected=true]:rounded-none` : `rounded-(--cell-radius) bg-muted text-foreground data-[selected=true]:rounded-none`)
        if (outside) td += ' text-muted-foreground aria-selected:text-muted-foreground'
        if (booked) td = b.merge(td, 'text-muted-foreground opacity-50 opacity-100')
        const selected = from || to || mid || on
        const data = [on && 'data-selected-single="true"', from && 'data-range-start="true"', to && 'data-range-end="true"', mid && 'data-range-middle="true"'].filter(Boolean).join(' ')
        const price = s.price && !outside ? `<span>${d.getDay() % 6 === 0 ? '$120' : '$100'}</span>` : ''
        return `<td class="${td}" data-selected="${selected}"><button type="button" data-slot="button" class="${dayButton(booked ? 'line-through' : '')}" ${data}${booked ? ' disabled' : ''}>${words(d)}${price}</button></td>`
      })
      // getWeek: the week that holds 1 January is week 1
      const number = s.numbers ? `<td class="text-[0.8rem] text-muted-foreground select-none"><div class="flex size-(--cell-size) items-center justify-center text-center">${String(w + 1).padStart(2, '0')}</div></td>` : ''
      return `<tr class="mt-2 flex w-full">${number}${cells.join('')}</tr>`
    })
    return `<div class="flex w-full flex-col gap-4"><div class="flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)">${caption}</div><table class="w-full border-collapse"><thead>${head}</thead><tbody>${rows.join('')}</tbody></table></div>`
  })
  // live's nav lies over the whole calendar, so on a phone both arrows stand at the first month's caption
  const arrow = (side: string, icon: string) => `<button type="button" data-slot="button" class="${nav}" style="position:absolute;top:0;${s.rtl ? (side === 'left' ? 'right' : 'left') : side}:0">${s.rtl ? (icon === LEFT ? RIGHT : LEFT) : icon}</button>`
  const arrows = arrow('left', LEFT) + arrow('right', RIGHT)
  // two months are side by side from 768 up and one over the other below it
  const body = `<div${s.rtl ? ' dir="rtl"' : ''} class="group/calendar bg-background w-fit ${s.footer ? root.replace(/^p-\S+/, 'p-0') : root}${s.cell ? ` ${s.cell}` : ''}${s.frame === 'border' ? (ny ? ' rounded-md border shadow-sm' : ' rounded-lg border') : ' bg-transparent'}"><div class="relative flex flex-col gap-4 md:flex-row">${arrows}${months.join('')}</div></div>`
  if (s.frame === 'border') return body
  const card = of('card')
  if (!s.footer) return `<div class="${card.merge(card.slot('card'), 'w-fit p-0')}">${body}</div>`
  // Card size="sm" with CardContent around a p-0 calendar; new-york-v4's card has no size
  const sm = ny ? '' : ' data-size="sm"'
  const root2 = `<div${sm} class="group/card ${card.merge(card.slot('card'), `w-fit${s.footer !== 'presets' ? '' : ny ? ' max-w-[316px]' : ' max-w-[300px]'}`)}">`
  const content = `<div data-slot="card-content" class="${card.slot('card-content')}">${body}</div>`
  const inner =
    s.footer === 'presets'
      ? ['Today', 'Tomorrow', 'In 3 days', 'In a week', 'In 2 weeks'].map((label) => `<button type="button" data-slot="button" class="${b.merge(b.variant('outline', 'sm'), 'flex-1')}">${label}</button>`).join('')
      : fields(of, ny)
  const extra = s.footer === 'presets' ? 'flex flex-wrap gap-2 border-t' : 'border-t bg-card'
  return `${root2}${content}<div data-slot="card-footer" class="${card.merge(card.slot('card-footer'), extra)}">${inner}</div></div>`
}

export const calendarPage: Entry = {
  note: 'Children of a column: 1 dropdown captions with a chosen day, 2 a range over two months, 3 booked days and today in a card, 4 the custom cell size with prices in a card, 5 week numbers in a card, 6 right to left (Arabic), 7 Persian, 8 a card with preset buttons, 9 a card with time fields.',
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
