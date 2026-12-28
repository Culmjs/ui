// shadcn.calendar: the drawn month (calendar.ts) inside the island `shadcn-calendar`. The island's settings are the block's whole state: each block
// setting writes one and draws the picture again from them, so the editor and a page without script show what the script will start from.
import type { BlockDef, Node, Setting, SettingFn } from '@culmjs/core'
import { c } from '../palette.ts'
import { add, iso, parseIso } from '../islands/lib/dates.ts'
import { calendarValues } from '../styles/calendar.ts'
import { inputGroupValues } from '../styles/input-group.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { calendarFrame, calendarPicture, type CalendarPicture } from './calendar.ts'

export type CalendarSettings = Partial<{
  mode: 'single' | 'multiple' | 'range'
  month: string
  selected: string
  booked: string
  name: string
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
  rtl: boolean
  price: string
  weekendPrice: string
  cell: number
}>

const PRESETS = ['Today', 'Tomorrow', 'In 3 days', 'In a week', 'In 2 weeks']
const text = (id: string, words: string, base: Record<string, unknown>): Node => ({ id, kind: 'text', name: 'Label', slot: {}, props: { level: 'span', runs: [{ text: words }] }, style: { base: { margin: 0, ...base } } }) as Node

function footerOf(style: StyleName, kind: 'presets' | 'time', width: number): Node {
  const top = { width: 1, color: c('border') }
  const base = { padding: 12, gap: 8, width: { n: width, unit: 'px' }, borderTop: top }
  if (kind === 'presets') {
    const button = buttonKit(style).styleOf('outline', 'sm')
    // shadcn's `flex-wrap` with `flex-1` as the card breaks it: three buttons and two, each row filled
    const presets = PRESETS.map((label, i): Node => ({ id: `pre${i}`, kind: 'button', name: label, slot: {}, props: { label, type: 'button' }, style: { ...button, base: { ...button.base, width: 'fill' } } }))
    const line = (id: string, children: Node[]): Node => ({ id, kind: 'row', name: 'Presets', slot: {}, style: { base: { gap: 8 }, phone: { direction: 'row' } }, children })
    return { id: 'foot', kind: 'column', name: 'Presets', slot: {}, style: { base }, children: [line('foot1', presets.slice(0, 3)), line('foot2', presets.slice(3))] } as Node
  }
  const v = inputGroupValues[style]
  const field = (i: number, label: string, value: string): Node => ({
    id: `tf${i}`,
    kind: 'column',
    name: label,
    slot: {},
    style: { base: { gap: 8 } },
    children: [
      text(`tl${i}`, label, { size: 14, weight: 500, lineHeight: 1.375 }),
      {
        id: `tm${i}`,
        kind: 'row',
        name: 'Time',
        slot: {},
        style: { base: { height: { n: v.height, unit: 'px' }, padding: [0, 10, 0, 10], align: 'center', justify: 'between', radius: v.radius, border: { width: 1, color: v.border } }, phone: { direction: 'row' } },
        children: [text(`tm${i}v`, value, { size: 14, lineHeight: 20 / 14 }), { id: `tm${i}i`, kind: 'icon', name: 'Clock', slot: {}, props: { name: 'clock' }, style: { base: { size: 16, color: c('muted-foreground') } } }],
      },
    ],
  })
  return { id: 'foot', kind: 'column', name: 'Times', slot: {}, style: { base: { ...base, gap: 16 } }, children: [field(0, 'Start Time', '10:30:00'), field(1, 'End Time', '12:30:00')] } as Node
}

function pictureOf(style: StyleName, s: CalendarSettings): CalendarPicture {
  const first = s.selected?.split(/[,/]/)[0]
  return {
    month: (parseIso(s.month) ? s.month! : parseIso(first) ? first! : '2026-01').slice(0, 7),
    months: s.months === '2' ? 2 : 1,
    mode: s.mode,
    selected: s.selected,
    booked: s.booked?.split(','),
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
    // a Nova or Rhea Card sets text-sm, which the weekday heads inherit
    weekdayLine: s.frame === 'card' && style !== 'new-york' ? 20 / 14 : undefined,
  }
}

const frameOf = (style: StyleName, s: CalendarSettings): Node => {
  const picture = calendarPicture(style, pictureOf(style, s))
  const v = calendarValues[style]
  const width = (s.cell ?? v.cell) * (s.weekNumbers ? 8 : 7) + v.pad * 2
  const footer = s.footer && s.footer !== 'none' ? [footerOf(style, s.footer, width)] : []
  return { ...calendarFrame(style, s.frame ?? 'border', [picture, ...footer]), id: 'frame' }
}

export const calendarIsland = (style: StyleName, settings: CalendarSettings): Node => ({ id: 'root', kind: 'island', name: 'Calendar', slot: {}, props: { island: 'shadcn-calendar', settings }, style: { base: { width: 'fit' } }, children: [frameOf(style, settings)] })

const YES = ['weekNumbers', 'fixedWeeks', 'rtl', 'longMonth']
const fnOf = (style: StyleName, key: keyof CalendarSettings): SettingFn => ({
  read: (root) => (root.props?.settings as CalendarSettings)?.[key] ?? (YES.includes(key) ? false : ''),
  apply: (root, value) => {
    const settings = { ...(root.props!.settings as CalendarSettings), [key]: value }
    if (value === '' || value === false) delete settings[key]
    root.props!.settings = settings
    // inside a placed block the ids carry the block's own
    const pre = root.id === 'root' || root.id.includes('.') ? '' : `${root.id}.`
    const named = (n: Node): Node => ({ ...n, id: `${pre}${n.id}`, ...(n.children && { children: n.children.map(named) }) })
    root.children = [named(frameOf(style, settings))]
    return root
  },
})

const select = (key: keyof CalendarSettings, label: string, options: [string, string][]): Setting => ({ key, label, type: 'select', options: options.map(([value, label]) => ({ value, label })), fn: `shadcn.calendar.${key}` })
const field = (key: keyof CalendarSettings, label: string, type: 'text' | 'switch' = 'text'): Setting => ({ key, label, type, fn: `shadcn.calendar.${key}` })

const SETTINGS: Setting[] = [
  select('mode', 'Choose', [['single', 'One day'], ['multiple', 'Several days'], ['range', 'A range']]),
  field('selected', 'Chosen (2026-01-12; several with commas; a range with /)'),
  field('month', 'Month shown (2026-01; blank: the chosen day’s, else this month)'),
  field('booked', 'Days that cannot be chosen (dates with commas)'),
  // draws nothing: written in place, so that the block stays as inserted and keeps its `culm check` allows
  { key: 'name', label: 'Form field name (inside a form)', type: 'text', actions: [{ do: 'set', path: '$root.props.settings.name', unsetWhenEmpty: true }] },
  select('caption', 'Caption', [['label', 'Month and year'], ['dropdown', 'Dropdowns']]),
  select('months', 'Months', [['1', 'One'], ['2', 'Two']]),
  field('weekNumbers', 'Week numbers', 'switch'),
  field('fixedWeeks', 'Always six weeks', 'switch'),
  select('frame', 'Frame', [['border', 'Border'], ['card', 'Card'], ['none', 'None']]),
  select('footer', 'Footer', [['none', 'None'], ['presets', 'Presets'], ['time', 'Start and end time']]),
  select('calendar', 'Calendar', [['gregory', 'Gregorian'], ['persian', 'Persian']]),
  field('locale', 'Language (en-US, ar-SA, fa-IR)'),
  select('weekStart', 'Week starts', [['', 'By calendar'], ['0', 'Sunday'], ['1', 'Monday'], ['6', 'Saturday']]),
  field('rtl', 'Right to left', 'switch'),
  field('price', 'Price under each day'),
  field('weekendPrice', 'Weekend price'),
]

export const calendarSettingFns = (style: StyleName): Record<string, SettingFn> => Object.fromEntries(SETTINGS.filter((s) => s.fn).map((s) => [`shadcn.calendar.${s.key}`, fnOf(style, s.key as keyof CalendarSettings)]))

/** The previews of shadcn's calendar page, each with fixed dates. */
const LOOKS: [string, string, CalendarSettings][] = [
  ['basic', 'Basic', { month: '2026-01' }],
  ['demo', 'Dropdowns', { month: '2026-01', selected: '2026-01-12', caption: 'dropdown' }],
  ['range', 'Range', { mode: 'range', month: '2026-01', selected: '2026-01-12/2026-02-11', months: '2' }],
  ['booked-dates', 'Booked dates', { month: '2026-01', selected: '2026-01-06', booked: Array.from({ length: 15 }, (_, i) => iso(add(parseIso('2026-01-12')!, i))).join(','), frame: 'card' }],
  ['custom-days', 'Custom days', { mode: 'range', month: '2025-12', selected: '2025-12-08/2025-12-18', caption: 'dropdown', longMonth: true, price: '$100', weekendPrice: '$120', cell: 48, frame: 'card' }],
  ['week-numbers', 'Week numbers', { month: '2026-01', selected: '2026-01-12', weekNumbers: true, frame: 'card' }],
  ['presets', 'Presets', { month: '2026-02', selected: '2026-02-12', fixedWeeks: true, cell: 38, footer: 'presets', frame: 'card' }],
  ['time', 'Date and time', { month: '2026-01', selected: '2026-01-12', footer: 'time', frame: 'card' }],
  ['rtl', 'Right to left', { month: '2026-01', selected: '2026-01-12', caption: 'dropdown', locale: 'ar-SA', rtl: true, cell: 36 }],
  ['hijri', 'Persian', { month: '2025-06', selected: '2025-06-12', calendar: 'persian' }],
]

export function calendarKit(style: StyleName): BlockDef {
  return {
    id: 'shadcn.calendar',
    version: 1,
    name: 'Calendar',
    category: 'content',
    guide:
      'A month to choose a date in: one day, several or a range. It is the island shadcn-calendar, so it needs the kit listed in the site’s plugins; without script it shows the drawn month and cannot change or post. Set month blank to open on the current month; set name and put the block in a form to post the date (a range posts from/to). Weighs about 13,000 bytes of css a month: a second calendar on a page needs a raised limits.css.',
    looks: LOOKS.map(([id, name, settings]) => ({ id, name, tree: calendarIsland(style, settings) })),
    settings: SETTINGS,
  }
}

export const calendarBlock: BlockDef = calendarKit('new-york')
