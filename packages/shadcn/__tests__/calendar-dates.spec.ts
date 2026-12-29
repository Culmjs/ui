// The calendar's arithmetic (src/islands/lib/dates.ts): Gregorian and Persian months from `Intl`, react-day-picker's week numbers and range presses.
import test from 'node:test'
import assert from 'node:assert/strict'
import { addMonths, dayKind, grid, heads, iso, localeOf, mark, monthStart, parseIso, pick, pickedText, shiftMonths, title, weekNumber, type Cal, type Picked } from '../src/islands/lib/dates.ts'
import { chartRtlMeasure } from '../src/blocks/chart-rtl.ts'
import { calendarKit, frameOf } from '../src/blocks/calendar-block.ts'

const G: Cal = { calendar: 'gregory', locale: 'en-US', weekStart: 0 }
const P: Cal = { calendar: 'persian', locale: 'fa-IR', weekStart: 6 }
const d = (s: string) => parseIso(s)!

test('months: lengths, weeks, the same day a month on, week numbers', () => {
  assert.equal(parseIso('2026-02-30'), undefined)
  assert.equal(grid(d('2026-02-01'), G).used, 4)
  assert.equal(grid(d('2026-08-01'), G).used, 6)
  assert.equal(iso(shiftMonths(d('2026-01-31'), 1, G)), '2026-02-28')
  assert.equal(iso(addMonths(d('2026-01-15'), -1, G)), '2025-12-01')
  assert.equal(weekNumber(d('2025-12-28'), G), 1)
  assert.equal(weekNumber(d('2026-01-04'), G), 2)
  assert.equal(title(d('2026-01-01'), G), 'January 2026')
})

test('the Persian calendar starts its month and week where Intl says', () => {
  const start = monthStart(d('2025-06-12'), P)
  assert.equal(iso(start), '2025-05-22')
  assert.equal(title(start, P), 'خرداد ۱۴۰۴')
  assert.equal(iso(addMonths(start, 1, P)), '2025-06-22')
  assert.equal(heads(P)[0].short, 'ش')
})

test('a range grows from its first day, moves an end, and the only day pressed again clears it', () => {
  let p: Picked = { dates: [] }
  const press = (s: string) => pickedText('range', (p = pick('range', p, d(s))))
  assert.equal(press('2026-01-12'), '2026-01-12/2026-01-12')
  assert.equal(press('2026-01-12'), '')
  assert.equal(press('2026-01-12'), '2026-01-12/2026-01-12')
  assert.equal(press('2026-01-20'), '2026-01-12/2026-01-20')
  assert.equal(press('2026-01-15'), '2026-01-12/2026-01-15')
  assert.equal(press('2026-01-02'), '2026-01-02/2026-01-15')
  assert.equal(press('2026-01-15'), '2026-01-15/2026-01-15')
  assert.equal(press('2026-01-15'), '')
  assert.equal(mark(d('2026-01-13'), 'range', { dates: [], from: d('2026-01-12'), to: d('2026-01-14') }), 'mid')
  assert.equal(dayKind('mid', { column: 6, today: false, outside: false, off: false, booked: false, gone: false }), 'mide')
})

test('a locale Intl refuses is no locale', () => {
  assert.equal(localeOf('Sample locale'), undefined)
  assert.equal(localeOf('ar-sa'), 'ar-SA')
})

test('no month and no chosen day: the month is not shown until the module sets the visitor\u2019s', () => {
  const block = calendarKit('nova').looks.find((l) => l.id === 'default')!.tree
  assert.equal(block.children!.find((n) => n.kind === 'island')!.children![0].style!.base!.opacity, 0)
  assert.equal(calendarKit('nova').looks.find((l) => l.id === 'basic')!.tree.children!.find((n) => n.kind === 'island')!.children![0].style!.base!.opacity, undefined)
})

test('a right-to-left page: culm check names a calendar not set for it', () => {
  const block = (rtl: string) => ({ id: 'c', kind: 'column', name: 'Calendar', origin: { block: 'shadcn.calendar' }, children: [{ id: 'c.isl', kind: 'island', props: { settings: rtl ? { rtl } : {} } }] })
  const hits = (dir: string, rtl: string) => chartRtlMeasure.checks({ dir, trees: [block(rtl)] } as never).map((h) => h.rule)
  assert.deepEqual(hits('rtl', ''), ['calendar-rtl'])
  assert.deepEqual(hits('rtl', 'mirror'), ['calendar-rtl'])
  assert.deepEqual(hits('rtl', 'site'), [])
  assert.deepEqual(hits('ltr', 'mirror'), [])
})

test('the block draws what its settings say: the limits, its words, either right to left', () => {
  const of = (s: Parameters<typeof frameOf>[1]) => JSON.stringify(frameOf('nova', { month: '2026-01', ...s }))
  const node = (s: Parameters<typeof frameOf>[1], id: string) => {
    let found: any
    JSON.parse(of(s), (_, v) => (v?.id === id && (found = v), v))
    return found
  }
  assert.ok(node({ min: '2026-01-07' }, 'm0w0d0').props.disabled)
  assert.equal(node({ min: '2026-01-07' }, 'm0prev').style.base.opacity, 0.5)
  assert.ok(!node({ max: '2026-03-01' }, 'm0next').style.base.opacity)
  assert.equal(node({ prevLabel: 'Avant' }, 'm0prev').props.label, 'Avant')
  assert.equal(node({ footer: 'presets', presetLabels: 'Un, Deux' }, 'pre1').props.label, 'Deux')
  assert.ok(of({ footer: 'time', startLabel: 'Début' }).includes('"Début"'))
  // the arrow at the left: a month back where the page reads left to right, a month on where it reads right to left
  assert.deepEqual([node({}, 'm0prevb').style.base.inset.left?.n, node({ rtl: 'site' }, 'm0nextb').style.base.inset.left?.n], [8, 8])
  assert.equal(node({ rtl: 'site' }, 'm0prev').props.icon, 'chevron-right')
  assert.ok(!of({ rtl: 'site' }).includes('"flip"') && of({ rtl: 'mirror' }).includes('"flip"'))
})
