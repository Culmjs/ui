import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { compilePage, createRegistry, emptySite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { gate } from '@culmjs/ui-base'
import ui from '../src/index.ts'
import { calendarFrame, calendarPicture, type CalendarPicture } from '../src/blocks/calendar.ts'
import type { StyleName } from '../src/styles/index.ts'
import { nth, refPage } from './exact-style.ts'
import { fails, line } from './pins.ts'

const booked = Array.from({ length: 15 }, (_, i) => `2026-01-${12 + i}`)
// the cells of gate/pages-calendar.ts, in its order
const SHOTS: [string, 'border' | 'card', CalendarPicture][] = [
  ['dropdown captions, a chosen day', 'border', { month: '2026-01', selected: '2026-01-12', caption: 'dropdown' }],
  ['a range over two months', 'border', { month: '2026-01', months: 2, mode: 'range', selected: '2026-01-12/2026-02-11' }],
  ['booked days and today', 'card', { month: '2026-01', selected: '2026-01-06', booked, today: '2026-01-28' }],
  ['the custom cell size with prices', 'card', { month: '2025-12', mode: 'range', selected: '2025-12-08/2025-12-18', prices: ['$100', '$120'], cell: 48, caption: 'dropdown', longMonth: true }],
  ['week numbers', 'card', { month: '2026-01', selected: '2026-01-12', weekNumbers: true }],
]

/** The drawn month of each shot against the style's reference page, rest, at 1280, 834 and 390, light and dark. */
export function calendarSuite(style: StyleName) {
  test.todo('gap calendar-static: without the script the month is drawn and nothing moves (calendar-behaviour.spec.ts)')
  test.todo('gap calendar-css: a calendar takes 9,000 to 11,000 of a page’s 16,000 bytes of css')
  test.todo('gap calendar-time-field: core has no time field (calendar-site.spec.ts posts the script’s own)')
  let reference: string
  let page: string
  before(async () => {
    reference = await refPage(style, 'calendar')
    const registry = createRegistry()
    registry.use(ui)
    const site = emptySite('Ada', ui.looks!.find((l) => l.id === 'shadcn-neutral')!)
    site.pages[0].root.style = { base: { padding: 24, gap: 24, align: 'start' } }
    site.pages[0].root.children = SHOTS.map(([, frame, o], i): Node => JSON.parse(JSON.stringify(calendarFrame(style, frame, [calendarPicture(style, frame === 'card' && style !== 'new-york' ? { ...o, weekdayLine: 20 / 14 } : o)])), (k, v) => (k === 'id' && typeof v === 'string' && !v.startsWith('shadcn') ? `a${i}${v}` : v)))
    const compiled = compilePage(site, 'home', { registry, limits: { css: false } })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems.slice(0, 5)))
    page = compiled.html
  })
  for (const [i, [name]] of SHOTS.entries()) {
    test(`${style} calendar, ${name}: matches shadcn`, { timeout: 300_000 }, async (t) => {
      // tall: the last shots are below 1400 px. No phone cell for the 48 px cells: that box is 384 px wide and its shot would leave a 390 px viewport
      const cells = await gate({ reference, culm: page, selector: nth(i + 1), states: ['rest'], height: 2000, ...(SHOTS[i][2].cell === 48 && { widths: [1280, 834] }) })
      t.diagnostic(line(cells))
      assert.deepEqual(fails(cells), [])
    })
  }

  // a selector both pages answer: the pointer and the Tab key go to the first match, inside the shot's clip
  // the drawn weekdays are a row of the one tbody, shadcn's are in a thead
  const day = (week: number, column: number) => `:is(thead + tbody > tr:nth-child(${week}), tbody:first-child > tr:nth-child(${week + 1})) td:nth-child(${column}) button`
  const PARTS: [string, number, string][] = [
    ['the previous-month button', 0, 'button'],
    ['a day', 0, day(3, 4)],
    ['the chosen day', 0, day(3, 2)],
    ['the start of a range', 1, day(3, 2)],
    ['inside a range', 1, day(4, 3)],
    ['today', 2, day(5, 4)],
  ]
  for (const [name, i, part] of PARTS) {
    test(`${style} calendar, ${name}: hover and focus-visible match shadcn`, { timeout: 300_000 }, async (t) => {
      const selector = nth(i + 1)
      const inner = `${selector} ${part}`
      // only this shot: the Tab key then reaches the part within the gate's 40 presses
      const only = (html: string) => html.replace('</head>', `<style>main > div > :not(:nth-child(${i + 1})) { display: none !important }</style></head>`)
      const cells = await gate({ reference: only(reference), culm: only(page), selector: `main > div > :nth-child(${i + 1})`, hover: inner, focus: inner, states: ['hover', 'focus-visible'], height: 2000 })
      t.diagnostic(line(cells))
      assert.deepEqual(fails(cells), [])
    })
  }
}
