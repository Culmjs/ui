// Calendar arithmetic with `Date` and `Intl` only, for any calendar `Intl` knows (`gregory`, `persian`): the blocks draw the fallback month with it and the calendar module redraws with it.
// A day is a `Date` at local noon, so a clock change never moves it to another day. ISO strings are Gregorian `YYYY-MM-DD`.
export type Cal = { calendar: string; locale: string; weekStart: number }

export const day = (y: number, m: number, d: number) => new Date(y, m, d, 12)
export const add = (d: Date, n: number) => day(d.getFullYear(), d.getMonth(), d.getDate() + n)
const two = (n: number | string) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
/** `2026-01-12` (or `2026-01`, its first day); undefined for anything else, a day the month does not have included. */
export function parseIso(s: unknown): Date | undefined {
  const m = /^(\d{4})-(\d\d)(?:-(\d\d))?$/.exec(String(s ?? ''))
  if (!m) return
  const d = day(+m[1], +m[2] - 1, +(m[3] ?? 1))
  return iso(d).startsWith(m[0]) ? d : undefined
}
export const same = (a?: Date, b?: Date) => !!a && !!b && iso(a) === iso(b)

const formats = new Map<string, Intl.DateTimeFormat>()
/** The language tag, or undefined where `Intl` refuses it: a mistyped setting must not stop a page or a build. */
export const localeOf = (tag: unknown): string | undefined => {
  try {
    return tag ? Intl.getCanonicalLocales(String(tag))[0] : undefined
  } catch {
    return undefined
  }
}

export function format(d: Date, locale: string, calendar: string, options: Intl.DateTimeFormatOptions): string {
  const key = `${locale}|${calendar}|${JSON.stringify(options)}`
  let f = formats.get(key)
  if (!f) formats.set(key, (f = new Intl.DateTimeFormat(locale, { ...options, calendar })))
  return f.format(d)
}
/** The day of the month in a calendar, 1 to 31. */
export const dayOf = (d: Date, c: Cal) => (c.calendar === 'gregory' ? d.getDate() : parseInt(format(d, 'en-US-u-nu-latn', c.calendar, { day: 'numeric' }), 10))
export const monthStart = (d: Date, c: Cal) => add(d, 1 - dayOf(d, c))
export function addMonths(d: Date, n: number, c: Cal): Date {
  let start = monthStart(d, c)
  for (let i = 0; i < Math.abs(n); i++) start = monthStart(add(start, n > 0 ? 32 : -1), c)
  return start
}
export const monthLength = (d: Date, c: Cal) => dayOf(add(addMonths(d, 1, c), -1), c)
/** The same day `n` months on, or that month's last (PageUp and PageDown). */
export const shiftMonths = (d: Date, n: number, c: Cal) => {
  const m = addMonths(d, n, c)
  return add(m, Math.min(dayOf(d, c), monthLength(m, c)) - 1)
}
export const startOfWeek = (d: Date, c: Cal) => add(d, -((d.getDay() - c.weekStart + 7) % 7))
/** react-day-picker's default week number: the week that holds 1 January is week 1. */
export function weekNumber(d: Date, c: Cal): number {
  const first = (y: number) => startOfWeek(day(y, 0, 1), c)
  const year = d >= first(d.getFullYear() + 1) ? d.getFullYear() + 1 : d.getFullYear()
  return Math.round((startOfWeek(d, c).getTime() - first(year).getTime()) / 864e5 / 7) + 1
}
/** The six weeks of the month `start` is in, and how many of them the month needs. */
export function grid(start: Date, c: Cal): { weeks: Date[][]; used: number } {
  const first = startOfWeek(start, c)
  const weeks = Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, i) => add(first, w * 7 + i)))
  const lead = Math.round((start.getTime() - first.getTime()) / 864e5)
  return { weeks, used: Math.ceil((lead + monthLength(start, c)) / 7) }
}

// react-day-picker writes two letters in English, the Arabic name without its article, and in Persian one letter, with a digit before it (Saturday first here)
const PERSIAN = ['ش', '۱ش', '۲ش', '۳ش', '۴ش', '۵ش', 'ج']
/** Arabic words with Latin digits, as react-day-picker writes them. */
export const digits = (c: Cal) => (c.locale.startsWith('ar') ? `${c.locale}-u-nu-latn` : c.locale)
/** The seven column heads, from the week's first day. */
export function heads(c: Cal): { short: string; long: string }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const wd = (c.weekStart + i) % 7
    const d = day(2023, 0, 1 + wd) // 1 January 2023 was a Sunday
    const long = format(d, c.locale, c.calendar, { weekday: 'long' })
    const short = c.locale.startsWith('fa') ? PERSIAN[(wd + 1) % 7] : c.locale.startsWith('ar') ? long.replace(/^ال/, '') : format(d, c.locale, c.calendar, { weekday: 'short' }).slice(0, c.locale.startsWith('en') ? 2 : undefined)
    return { short, long }
  })
}
export const monthName = (d: Date, c: Cal, month: 'long' | 'short' = 'long') => format(d, digits(c), c.calendar, { month })
/** The year alone, without the era a calendar adds. */
export const yearName = (d: Date, c: Cal) => format(d, digits(c), c.calendar, { year: 'numeric' }).replace(/[^\p{Nd}]/gu, '')
/** `December 2026`, in the locale's words and the calendar's year. */
export const title = (d: Date, c: Cal) => `${monthName(d, c)} ${yearName(d, c)}`
/** A day's number as the locale writes it. */
export const label = (d: Date, c: Cal) => format(d, digits(c), c.calendar, { day: 'numeric' })

export type Mode = 'single' | 'multiple' | 'range'
export type Picked = { dates: Date[]; from?: Date; to?: Date }
/** What a press on `d` chooses, as react-day-picker does it: single toggles, multiple adds or takes away, a range grows from its first day (a press inside or before moves an end; the only day pressed again clears it). */
export function pick(mode: Mode, p: Picked, d: Date): Picked {
  if (mode === 'single') return { dates: same(p.dates[0], d) ? [] : [d] }
  if (mode === 'multiple') return { dates: p.dates.some((x) => same(x, d)) ? p.dates.filter((x) => !same(x, d)) : [...p.dates, d].sort((a, b) => +a - +b) }
  const { from, to } = p
  // the first press is a range of one day, as shadcn's: pressed again it clears
  if (!from) return { dates: [], from: d, to: d }
  if (!to) return d < from ? { dates: [], from: d, to: from } : { dates: [], from, to: d }
  if (same(d, from) && same(d, to)) return { dates: [] }
  if (same(d, from) || same(d, to)) return { dates: [], from: d, to: d }
  return d < from ? { dates: [], from: d, to } : { dates: [], from, to: d }
}

/** The mark of a day: `plain`, `on` (chosen), `from`, `mid`, `to`; a range of one day is `on`. */
export function mark(d: Date, mode: Mode, p: Picked): 'plain' | 'on' | 'from' | 'mid' | 'to' {
  if (mode !== 'range') return p.dates.some((x) => same(x, d)) ? 'on' : 'plain'
  const { from, to } = p
  if (same(d, from)) return !to || same(from, to) ? 'on' : 'from'
  if (same(d, to)) return 'to'
  return from && to && d > from && d < to ? 'mid' : 'plain'
}

/** The dates of the calendar's settings as the visitor has them, by the day `now`: `today`, `12` (of this month; in `month` a month of this year) and `02-12` (of this year). Items are trimmed; `min` and `max` on a day the month lacks mean its last day.
 *  Both ends of a range (or `min` and `max`) the visitor's own and the end before the start: the end is next year (a day of the month alone: next month). */
export function resolve(s: Record<string, unknown>, now: string): void {
  const raw = { ...s }
  for (const k of ['selected', 'month', 'booked', 'min', 'max'])
    if (s[k])
      s[k] = String(s[k]).replace(/[^,/]+/g, (item) => {
        const t = item.trim()
        const m = /^(?:(?:(\d{4})-)?(\d\d?)-)?(\d\d?)$/.exec(t)
        if (!m) return t.toLowerCase() === 'today' ? now : t
        let [, y = now.slice(0, 4), mo, d] = m
        if (k === 'month' && !mo) return `${y}-${two(d)}`
        mo ||= now.slice(5, 7)
        if (k[0] === 'm') d = Math.min(+d, day(+y, +mo, 0).getDate()) as unknown as string
        return `${y}-${two(mo)}-${two(d)}`
      })
  // the end before the start: a day alone is next month's, a month and day next year's. An item written as it now reads had its year, and stays
  const later = (from: string, to: string, written: string) => {
    if (!(to < from) || written.includes(to)) return to
    const [y, m, d] = to.split('-').map(Number)
    const year = +written.includes('-')
    return iso(day(y + year, m - year, d))
  }
  const [from, to] = String(s.selected).split('/')
  if (to) s.selected = `${from}/${later(from, to, String(raw.selected).split('/')[1])}`
  if (s.max && s.min !== raw.min) s.max = later(s.min as string, s.max as string, raw.max as string)
}

/** `2026-01-12`, `2026-01-12,2026-01-14` or `2026-01-12/2026-02-11` as the chosen days. */
export function parsePicked(mode: Mode, s: unknown): Picked {
  const items = String(s ?? '').split(mode === 'range' ? '/' : ',')
  const days = items.map((t) => parseIso(t.trim()))
  // a range with an end that is no day chooses nothing, not the other end as its start
  if (mode === 'range') return days.includes(undefined) ? { dates: [] } : { dates: [], from: days[0], to: days[1] }
  const all = days.filter((d): d is Date => !!d)
  return { dates: mode === 'single' ? all.slice(0, 1) : all }
}
export const pickedText = (mode: Mode, p: Picked) => (mode === 'range' ? [p.from, p.to].filter((d): d is Date => !!d).map(iso).join('/') : p.dates.map(iso).join(','))

/** The looks of a day: chosen (`on`, the two ends and the middle of a range, the middle at a week's first and last day), today, outside the month, not available, booked, and not drawn. The block draws one swatch of each. */
export const DAY_KINDS = ['plain', 'today', 'outside', 'off', 'booked', 'gone', 'on', 'ontoday', 'from', 'mid', 'mids', 'mide', 'to'] as const
export type DayKind = (typeof DAY_KINDS)[number]
export function dayKind(m: ReturnType<typeof mark>, o: { column: number; today: boolean; outside: boolean; off: boolean; booked: boolean; gone: boolean }): DayKind {
  if (o.gone) return 'gone'
  if (o.booked) return 'booked'
  if (o.off) return 'off'
  if (m === 'mid') return o.column === 0 ? 'mids' : o.column === 6 ? 'mide' : 'mid'
  if (m === 'on') return o.today ? 'ontoday' : 'on'
  if (m !== 'plain') return m
  return o.today ? 'today' : o.outside ? 'outside' : 'plain'
}

/** A date picker's words for what is chosen (`pickedText`), '' for nothing. `form` is `long` (January 5th, 2026), `short` (Jan 05, 2026) or `numeric`; `ends` are the words after each day of a month, with commas. */
export function pickerText(picked: string, c: Cal, form: unknown, ends: unknown): string {
  const short = form === 'short'
  const say = (day: string) => {
    const part = (o: Intl.DateTimeFormatOptions) => format(parseIso(day)!, digits(c), c.calendar, o)
    if (form === 'numeric') return part({})
    const n = part({ day: short ? '2-digit' : 'numeric' })
    return `${part({ month: short ? 'short' : 'long' })} ${n}${((ends || '') as string).split(',')[parseInt(n, 10) - 1] || ''}, ${part({ year: 'numeric' })}`
  }
  return (picked.match(/[\d-]+/g) || []).map(say).join(' - ')
}
