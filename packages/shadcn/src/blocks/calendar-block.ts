// shadcn.calendar: the drawn month (calendar.ts) inside the island `shadcn-calendar`. The island's settings are the block's whole state: each block
// setting writes one and draws the picture again from them, so the editor and a page without script show what the script will start from.
import type { BlockDef, Node, Setting, SettingFn } from '@culmjs/core'
import { c } from '../palette.ts'
import { add, iso, parseIso } from '../islands/lib/dates.ts'
import { fieldLayoutValues } from '../styles/field-layout.ts'
import { inputGroupValues } from '../styles/input-group.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { calendarFrame, calendarPicture, cellOf, type CalendarPicture } from './calendar.ts'

export type CalendarSettings = Partial<{
  mode: 'single' | 'multiple' | 'range'
  month: string
  selected: string
  booked: string
  caption: 'label' | 'dropdown'
  longMonth: boolean
  months: '1' | '2'
  weekNumbers: boolean
  fixedWeeks: boolean
  frame: 'border' | 'card' | 'none'
  footer: 'none' | 'presets' | 'time'
  calendar: 'gregory' | 'persian'
  locale: string
  weekStart: '' | '0' | '1' | '6'
  rtl: 'mirror' | 'site'
  min: string
  max: string
  presets: string
  presetLabels: string
  startLabel: string
  endLabel: string
  prevLabel: string
  nextLabel: string
  monthLabel: string
  yearLabel: string
  todayWord: string
  selectedWord: string
  price: string
  weekendPrice: string
  cell: number
}>

// every word the block and its module write: a blank setting takes these, so the module has none of its own
export const WORDS = {
  presetLabels: 'Today, Tomorrow, In 3 days, In a week, In 2 weeks',
  startLabel: 'Start Time',
  endLabel: 'End Time',
  prevLabel: 'Go to the Previous Month',
  nextLabel: 'Go to the Next Month',
  monthLabel: 'Choose the Month',
  yearLabel: 'Choose the Year',
  todayWord: 'Today',
  selectedWord: 'selected',
}
const text = (id: string, words: string, base: Record<string, unknown>): Node => ({ id, kind: 'text', name: 'Label', slot: {}, props: { level: 'span', runs: [{ text: words }] }, style: { base: { margin: 0, ...base } } }) as Node

/** `Card size="sm"`'s spacing (new-york's card has no size: its 24). */
const SPACE: Record<StyleName, number> = { 'new-york': 24, nova: 12, rhea: 16 }

/** lucide's clock-2, shadcn's own (core's `clock` icon points its hand at 4) */
const CLOCK_2 = 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M12 6v6l4-2'
// CardFooter `border-t`: nova's is a band with its own fill (the time example's `bg-card` takes it off), the others pad the top only and the card keeps its bottom
function footerOf(style: StyleName, kind: 'presets' | 'time', width: number, words: typeof WORDS): Node {
  const p = SPACE[style]
  const base = { gap: 8, width: { n: width, unit: 'px' }, borderTop: { width: 1, color: c('border') }, padding: style === 'nova' ? p : ([p, p, 0, p] as [number, number, number, number]), ...(style === 'nova' && kind === 'presets' && { bg: c('muted-50') }) }
  if (kind === 'presets') {
    const button = buttonKit(style).styleOf('outline', 'sm')
    // shadcn's `flex-wrap` with `flex-1` as the card breaks it: three buttons and two, each row filled
    const presets = words.presetLabels.split(',').map((l) => l.trim()).map((label, i): Node => ({ id: `pre${i}`, kind: 'button', name: label, slot: {}, props: { label, type: 'button' }, style: { ...button, base: { ...button.base, width: 'fill', minWidth: 'fit', lineHeight: 20 / 14 } } }))
    const line = (id: string, children: Node[]): Node => ({ id, kind: 'row', name: 'Presets', slot: {}, style: { base: { gap: 8 }, phone: { direction: 'row' } }, children })
    return { id: 'foot', kind: 'column', name: 'Presets', slot: {}, style: { base }, children: [line('foot1', presets.slice(0, 3)), line('foot2', presets.slice(3))] } as Node
  }
  const v = inputGroupValues[style]
  const field = (i: number, label: string, value: string): Node => ({
    id: `tf${i}`,
    kind: 'column',
    name: label,
    slot: {},
    style: { base: { gap: fieldLayoutValues[style].field } },
    children: [
      text(`tl${i}`, label, { size: 14, weight: 500, lineHeight: 1.375 }),
      {
        id: `tm${i}`,
        kind: 'row',
        name: 'Time',
        slot: {},
        style: { base: { height: { n: v.height, unit: 'px' }, padding: [0, v.input.px, 0, v.addon.inline], align: 'center', gap: v.input.near, radius: v.radius, border: { width: 1, color: v.border }, transition: { what: 'colour', ms: 150, ease: 'smooth' }, ...(v.fill.light && { bg: v.fill.light }), ...(v.xs && { shadow: [{ style: 'shadcn-shadow-xs' }] }) }, ...(v.fill.dark && { dark: { bg: v.fill.dark } }), phone: { direction: 'row' } },
        // InputGroupAddon's default place is the start
        children: [{ id: `tm${i}i`, kind: 'shape', name: 'Clock', slot: {}, props: { geometry: { type: 'path', d: CLOCK_2, view: [24, 24] }, fill: 'none', stroke: { color: c('muted-foreground'), width: 2 } }, style: { base: { width: { n: 16, unit: 'px' }, height: { n: 16, unit: 'px' } } } }, { ...text(`tm${i}v`, value, { size: 14, lineHeight: 20 / 14 }), style: { base: { margin: 0, size: 14, lineHeight: 20 / 14 }, phone: { size: 16, lineHeight: 1.5 } } }],
      },
    ],
  })
  return { id: 'foot', kind: 'column', name: 'Times', slot: {}, style: { base: { ...base, gap: fieldLayoutValues[style].group } }, children: [field(0, words.startLabel, '10:30:00 AM'), field(1, words.endLabel, '12:30:00 PM')] } as Node
}

/** The month the settings name (itself, else the first chosen day's); none: the visitor's own, which only the module knows. */
export const monthOf = (s: CalendarSettings) => [s.month, s.selected?.split(/[,/]/)[0]].map((t) => t?.trim()).find(parseIso)

// the field a form posts, which the module keeps in step: the browser's own date field. An optional part of the block, since core takes a field only in a form
export function dateField(s: CalendarSettings): Node {
  const value = s.selected?.split(/[,/]/)[0].trim()
  return { id: 'date', kind: 'field', name: 'Date', slot: {}, props: { input: 'date', post: 'date', label: 'Date', ...(parseIso(value) && { value }) }, style: { base: { position: 'absolute', inset: { top: { n: 0, unit: 'px' }, left: { n: 0, unit: 'px' } } } } } as Node
}

function pictureOf(style: StyleName, s: CalendarSettings): CalendarPicture {
  return {
    // with no month and no chosen day the picture is not shown (frameOf): any month stands in, for the room
    // a month of five weeks whichever day the week starts on
    month: (monthOf(s) ?? '2026-04').slice(0, 7),
    months: s.months === '2' ? 2 : 1,
    mode: s.mode,
    selected: s.selected,
    booked: s.booked?.split(',').map((t) => t.trim()),
    caption: s.caption,
    longMonth: s.longMonth,
    weekNumbers: s.weekNumbers,
    fixedWeeks: s.fixedWeeks,
    prices: s.price ? [s.price, s.weekendPrice || s.price] : undefined,
    cell: s.cell,
    calendar: s.calendar,
    locale: s.locale || undefined,
    weekStart: s.weekStart ? Number(s.weekStart) : undefined,
    rtl: s.rtl,
    min: s.min,
    max: s.max,
    words: { ...WORDS, ...s },
    // a Nova or Rhea Card sets text-sm, which the weekday heads inherit
    weekdayLine: s.frame === 'card' && style !== 'new-york' ? 20 / 14 : undefined,
  }
}

export const frameOf = (style: StyleName, s: CalendarSettings): Node => {
  const footer = s.footer && s.footer !== 'none' ? s.footer : undefined
  // a footer sits in a card: CardContent pads the calendar's sides, which has no padding of its own. The presets card is `max-w-[300px]`, and its buttons fill that
  const p = SPACE[style]
  const month = cellOf(style, s) * (s.weekNumbers ? 8 : 7)
  const two = s.months === '2'
  // two months stand side by side, 16 px apart
  const inner = two ? month * 2 + 16 : month
  const width = footer === 'presets' && style !== 'new-york' && !two ? 300 : inner + p * 2
  const picture = calendarPicture(style, { ...pictureOf(style, s), ...(footer && { pad: { top: 0, left: p, right: width - p - inner } }) })
  if (!footer) return calendarFrame(style, s.frame ?? 'border', [picture])
  // CardContent's padding is the picture's own: a box around it would nest a form's calendar past core's 12 levels
  const card = calendarFrame(style, s.frame ?? 'border', [picture, footerOf(style, footer, width, { ...WORDS, ...s })], p)
  // the frame stays `fit`, its border outside the footer's width; two months keep their own element, which takes that width too
  if (two) {
    // on a phone the months are one column, so the card and its footer are one month wide
    const narrow = { width: { n: month + p * 2, unit: 'px' as const } }
    for (const part of card.children!) Object.assign(part.style!, { base: { ...part.style!.base, width: { n: width, unit: 'px' } }, phone: { ...part.style!.phone, ...narrow } })
  }
  return card
}

// a month only the visitor's clock names: clear, its buttons not there at all (no Tab stop, nothing read) and its month's words blank, until the module starts
export function unseen(frame: Node): void {
  frame.style!.base = { ...frame.style!.base, opacity: 0 }
  const blank = (n: Node) => {
    // a preset keeps its place, the footer's height is its buttons': off, so that Tab passes it
    if (/(^|\.)pre\d$/.test(n.id)) n.props = { ...n.props, disabled: true }
    else if (n.kind === 'button' && n.id !== 'presetface' && !n.style!.base!.hidden) n.style!.base = { ...n.style!.base, hidden: true }
    else if (/(^|\.)m\d(capt|mmt|yyt)$/.test(n.id)) n.props = { ...n.props, runs: [{ text: '\u00a0' }] }
    n.children?.forEach(blank)
  }
  blank(frame)
}

// core refuses a hidden field in a form, so where a month shows the field lies behind the calendar (the module hides it); with no month, on top
function childrenOf(style: StyleName, s: CalendarSettings, date: Node | undefined): Node[] {
  const frame = frameOf(style, s)
  if (!monthOf(s)) unseen(frame)
  // the frame is the island itself
  const island: Node = { ...frame, id: 'isl', kind: 'island', name: 'Month', props: { island: 'shadcn-calendar', settings: { ...WORDS, ...s } }, style: { ...frame.style, base: { width: 'fit', position: 'relative', ...frame.style!.base } } }
  if (!date) return [island]
  return monthOf(s) ? [date, island] : [island, date]
}

// a column, because a form takes no island directly and an island no field: the field a form posts is the island's neighbour
export const calendarIsland = (style: StyleName, settings: CalendarSettings): Node => ({
  id: 'root', kind: 'column', name: 'Calendar', slot: {}, style: { base: { width: 'fit', position: 'relative', gap: 0 } }, children: childrenOf(style, settings, dateField(settings)),
})

const YES = ['weekNumbers', 'fixedWeeks', 'longMonth', 'close', 'muted']
const isField = (n: Node) => n.kind === 'field'
const settingsOf = (root: Node) => root.children!.find((n) => n.kind === 'island')!.props!.settings as CalendarSettings
/** A setting written into the island's settings, the block drawn again from them; the date field keeps what its own settings wrote. The calendar's and the date picker's. */
export const redraw = (key: string, draw: (settings: CalendarSettings, date: Node | undefined) => Node[], unpack = (s: CalendarSettings): object => s): SettingFn => ({
  read: (root) => (unpack(settingsOf(root) ?? {}) as Record<string, unknown>)[key] ?? (YES.includes(key) ? false : ''),
  apply: (root, value) => {
    const settings: Record<string, unknown> = { ...unpack(settingsOf(root)), [key]: value }
    if (value === '' || value === false) delete settings[key]
    // inside a placed block the ids carry the block's own
    const pre = root.id === 'root' || root.id.includes('.') ? '' : `${root.id}.`
    const named = (n: Node): Node => ({ ...n, id: `${pre}${n.id}`, ...(n.props?.opens && { props: { ...n.props, opens: `${pre}${n.props.opens}` } }), ...(n.children && { children: n.children.map(named) }) })
    // the field keeps what its own settings wrote, and takes the new first chosen day
    const had = root.children!.find(isField)
    const date = had && { ...dateField(settings), props: { ...had.props, value: dateField(settings).props!.value } }
    if (date && date.props.value === undefined) delete (date.props as Record<string, unknown>).value
    root.children = draw(settings, date).map(named)
    return root
  },
})

const select = (key: keyof CalendarSettings, label: string, options: [string, string][]): Setting => ({ key, label, type: 'select', options: options.map(([value, label]) => ({ value, label })), fn: `shadcn.calendar.${key}` })
const field = (key: keyof CalendarSettings, label: string, type: 'text' | 'switch' = 'text'): Setting => ({ key, label, type, fn: `shadcn.calendar.${key}` })

const SETTINGS: Setting[] = [
  select('mode', 'Choose', [['single', 'One day'], ['multiple', 'Several days'], ['range', 'A range']]),
  field('selected', 'Chosen (2026-01-12, today, 12 or 01-12; several: commas; range: /)'),
  field('month', 'Month shown (2026-01, 03 or today; blank: the chosen day’s, else this month)'),
  field('booked', 'Days that cannot be chosen (dates with commas)'),
  // written in place, so that the block stays as inserted and keeps its `culm check` allows
  { key: 'posts', label: 'Send the date with a form (put the block in one)', type: 'select', options: [{ label: 'No', value: '' }, { label: 'Yes', value: 'yes' }], actions: [{ do: 'choose', options: { '': { parts: [] as string[] }, yes: { parts: ['date'] } }, default: '' }] },
  { key: 'name', label: 'Form field name (letters and digits, such as startDate)', type: 'text', actions: [{ do: 'set', path: 'date.props.post', unsetWhenEmpty: true }] },
  { key: 'required', label: 'A date is required', type: 'switch', actions: [{ do: 'set', path: 'date.props.required', unsetWhenEmpty: true }] },
  { key: 'dateLabel', label: 'Date field label', type: 'text', actions: [{ do: 'set', path: 'date.props.label', unsetWhenEmpty: true }] },
  select('caption', 'Caption', [['label', 'Month and year'], ['dropdown', 'Dropdowns']]),
  select('months', 'Months', [['1', 'One'], ['2', 'Two']]),
  field('weekNumbers', 'Week numbers', 'switch'),
  field('fixedWeeks', 'Always six weeks', 'switch'),
  select('frame', 'Frame', [['border', 'Border'], ['card', 'Card'], ['none', 'None']]),
  select('footer', 'Footer', [['none', 'None'], ['presets', 'Presets'], ['time', 'Start and end time']]),
  select('calendar', 'Calendar', [['gregory', 'Gregorian'], ['persian', 'Persian']]),
  field('locale', 'Language (en-US, ar-SA, fa-IR)'),
  select('weekStart', 'Week starts', [['', 'By calendar'], ['0', 'Sunday'], ['1', 'Monday'], ['6', 'Saturday']]),
  select('rtl', 'Right to left', [['', 'No'], ['mirror', 'Yes, on a left-to-right site'], ['site', 'The site is right to left']]),
  field('min', 'First day that can be chosen (2026-01-12 or today)'),
  field('max', 'Last day that can be chosen (a date or today)'),
  field('presets', 'Preset buttons: days from today (0,1,3,7,14)'),
  field('presetLabels', 'Preset buttons: their words, with commas'),
  field('startLabel', 'Start time label'),
  field('endLabel', 'End time label'),
  field('prevLabel', 'Previous month button, spoken'),
  field('nextLabel', 'Next month button, spoken'),
  field('monthLabel', 'Month dropdown, spoken'),
  field('yearLabel', 'Year dropdown, spoken'),
  field('todayWord', 'Spoken before today'),
  field('selectedWord', 'Spoken after a chosen day'),
  field('price', 'Price under each day'),
  field('weekendPrice', 'Weekend price'),
]

export const calendarSettingFns = (style: StyleName): Record<string, SettingFn> => Object.fromEntries(SETTINGS.filter((s) => s.fn).map((s) => [`shadcn.calendar.${s.key}`, redraw(s.key, (settings, date) => childrenOf(style, settings, date))]))

/** The previews of shadcn's calendar page, each with fixed dates. */
const LOOKS: [string, string, CalendarSettings][] = [
  // a site's own: no month set, so the visitor's current one
  ['default', 'This month', {}],
  ['basic', 'Basic', {}],
  ['demo', 'Dropdowns', { selected: 'today', caption: 'dropdown' }],
  ['range', 'Range', { mode: 'range', month: '2026-01', selected: '2026-01-12/2026-02-11', months: '2' }],
  ['booked-dates', 'Booked dates', { month: '2026-01', selected: '2026-01-06', booked: Array.from({ length: 15 }, (_, i) => iso(add(parseIso('2026-01-12')!, i))).join(','), frame: 'card' }],
  ['custom-days', 'Custom days', { mode: 'range', month: '2025-12', selected: '2025-12-08/2025-12-18', caption: 'dropdown', longMonth: true, price: '$100', weekendPrice: '$120', cell: 48, frame: 'card' }],
  ['week-numbers', 'Week numbers', { month: '2026-01', selected: '2026-01-12', weekNumbers: true, frame: 'card' }],
  ['presets', 'Presets', { month: 'today', selected: '02-12', fixedWeeks: true, cell: 38, footer: 'presets', frame: 'card' }],
  ['time', 'Date and time', { selected: '12', footer: 'time', frame: 'card' }],
  ['rtl', 'Right to left', { selected: 'today', caption: 'dropdown', locale: 'ar-SA', rtl: 'mirror', cell: 36 }],
  ['hijri', 'Persian', { month: '2025-06', selected: '2025-06-12', calendar: 'persian', rtl: 'mirror', cell: 32 }],
]

export function calendarKit(style: StyleName): BlockDef {
  return {
    id: 'shadcn.calendar',
    version: 1,
    name: 'Calendar',
    category: 'content',
    guide:
      'A month to choose one day, several or a range. Island shadcn-calendar: list the kit in the site’s plugins. It needs script to change. A blank month opens on the current one. In a form, posts=yes sends the date (a range as from/to); name it like startDate. Right to left: rtl=mirror on a left-to-right site, rtl=site on a right-to-left one. About 9–11 KB of css; custom days need limits.css 20000 in culm.json. Script: 9,218 of a page’s 12,073 B, so another scripted part needs limits.appScripts.',
    looks: LOOKS.map(([id, name, settings]) => ({ id, name, tree: calendarIsland(style, settings), optional: ['date'] })),
    settings: SETTINGS,
  }
}

export const calendarBlock: BlockDef = calendarKit('new-york')
