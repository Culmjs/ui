// The calendar module (src/islands/calendar.ts) on the drawn month, with a real mouse and keyboard.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { buildSync } from 'esbuild'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted } from '@culmjs/core'
import type { Node, Plugin } from '@culmjs/core'
import { openPage, type Page } from '@culmjs/ui-base'
import ui from '../src/index.ts'
import { calendarFrame, calendarPicture, type CalendarPicture } from '../src/blocks/calendar.ts'
import { calendarKit } from '../src/blocks/calendar-block.ts'
import { iso } from '../src/islands/lib/dates.ts'

const MODULE = buildSync({ entryPoints: [fileURLToPath(new URL('../src/islands/calendar.ts', import.meta.url))], bundle: true, minify: true, format: 'iife', globalName: 'M', write: false }).outputFiles[0].text
// a stand-in for the kit's island: a kept island is what gives the drawn nodes their ids
const stub: Plugin = { name: 't', version: 1, api: [2], runs: ['load', 'edit', 'build'], trust: 'in-page', islands: [{ name: 't-cal', module: 'export default () => {}', budget: 100, size: { h: 1 }, load: 'now', keep: true }] }
const registry = createRegistry()
registry.use(ui)
registry.use(stub)

function html(o: CalendarPicture): string {
  const site = emptySite('Ada', ui.looks!.find((l) => l.id === 'shadcn-neutral')!)
  const island: Node = { id: 'isl', kind: 'island', name: 'Calendar', slot: {}, props: { island: 't-cal' }, children: [calendarFrame('nova', 'border', [calendarPicture('nova', o)])] } // the block's frame is its island; here it stands in one
  site.pages[0].root.children = [island]
  const r = compilePage(site, 'home', { registry })
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.html.replace(/<script[\s\S]*?<\/script>/g, '')
}

let dir: string
let page: Page
let n = 0
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'culm-cal-'))
  page = await openPage('about:blank', 1280, 900)
})
after(async () => {
  await page?.close()
  await rm(dir, { recursive: true, force: true })
})

// the page's clock stands at one instant, so a test says which day it is; the zone is set beside it
const clock = (at: string) => `{ const R = Date; window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super('${at}') } static now() { return new R('${at}').getTime() } } }`

async function mount(o: CalendarPicture, settings: Record<string, unknown>, first = '') {
  const file = join(dir, `${++n}.html`)
  await writeFile(file, html(o))
  await page.send('Page.navigate', { url: pathToFileURL(file).href })
  for (let i = 0; i < 100 && !(await page.eval<boolean>(`location.href.endsWith('/${n}.html') && document.readyState === 'complete'`).catch(() => false)); i++) await new Promise((r) => setTimeout(r, 50))
  await page.eval(`(() => { ${first}; ${MODULE}
    for (const e of document.querySelectorAll('[id^="w-"]')) e.id = 'w-t.' + e.id.slice(2)
    const el = document.querySelector('[data-i]')
    const form = document.createElement('form'); el.before(form); form.append(el)
    // the block's date field, where the calendar has a name
    if (${'name' in settings}) el.insertAdjacentHTML('afterend', '<label><input type="date" name="d"></label>')
    window.off = M.default(el, ${JSON.stringify({ monthLabel: 'Choose the Month', yearLabel: 'Choose the Year', todayWord: 'Today', selectedWord: 'selected', ...settings })})
    return true })()`)
}
const at = (day: string) => `[data-day="${day}"]:has(button:not([disabled])) button`
const press = async (selector: string) => {
  const r = await page.eval<{ x: number; y: number }>(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(selector)})].at(-1); e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } })()`)
  await page.click(r.x, r.y)
}
const key = async (name: string, code: number, shift = false) => {
  for (const type of ['rawKeyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type, key: name, code: name, windowsVirtualKeyCode: code, modifiers: shift ? 8 : 0 })
}
const LEFT = () => key('ArrowLeft', 37)
const RIGHT = () => key('ArrowRight', 39)
const UP = () => key('ArrowUp', 38)
const DOWN = () => key('ArrowDown', 40)
const state = () =>
  page.eval<{ title: string; chosen: string[]; value: string; focus: string | undefined; stops: number; weeks: number }>(`(() => ({
    title: [...document.querySelectorAll('table')].map((t) => t.getAttribute('aria-label')).join(' | '),
    chosen: [...document.querySelectorAll('td[aria-selected="true"]')].filter((c) => !c.querySelector('button').disabled).map((c) => c.dataset.day),
    value: document.querySelector('[data-i] ~ label input')?.value ?? '',
    focus: document.activeElement.closest('td')?.dataset.day,
    stops: document.querySelectorAll('td[data-day] button[tabindex="0"]').length,
    weeks: [...document.querySelectorAll('tr')].filter((r) => r.querySelector('td[data-day]') && getComputedStyle(r.querySelector('td[data-day]')).display !== 'none').length,
  }))()`)
const bg = (day: string) => page.eval<string>(`getComputedStyle(document.querySelector('[data-day="${day}"] button')).backgroundColor`)

test('one day: a press chooses it, moves the fill, posts it, and a second press takes it back; the arrows move by day, week and month', { timeout: 60_000 }, async () => {
  await mount({ month: '2026-01', selected: '2026-01-12' }, { mode: 'single', selected: '2026-01-12', name: 'date' })
  let s = await state()
  assert.equal(s.title, 'January 2026')
  assert.deepEqual([s.chosen, s.value, s.stops, s.weeks], [['2026-01-12'], '2026-01-12', 1, 5])
  const [fill, clear] = [await bg('2026-01-12'), await bg('2026-01-14')]
  assert.notEqual(fill, clear)
  await press(at('2026-01-14'))
  s = await state()
  assert.deepEqual([s.chosen, s.value, s.focus], [['2026-01-14'], '2026-01-14', '2026-01-14'])
  await page.hover(0, 0)
  await new Promise((r) => setTimeout(r, 400)) // transition-all of the button
  assert.equal(await bg('2026-01-12'), clear)
  await press(at('2026-01-14'))
  assert.equal((await state()).value, '')

  await RIGHT()
  assert.equal((await state()).focus, '2026-01-15')
  await DOWN()
  assert.equal((await state()).focus, '2026-01-22')
  await UP()
  await LEFT()
  assert.equal((await state()).focus, '2026-01-14')
  await key('Home', 36)
  assert.equal((await state()).focus, '2026-01-11')
  await key('End', 35)
  assert.equal((await state()).focus, '2026-01-17')
  await key('PageDown', 34)
  s = await state()
  assert.deepEqual([s.title, s.focus], ['February 2026', '2026-02-17'])
  await key('PageUp', 33, true)
  assert.equal((await state()).focus, '2025-02-17')
  await key('Enter', 13)
  await page.send('Input.dispatchKeyEvent', { type: 'char', text: '\r' })
  // the month turns when the focus leaves it
  await key('PageDown', 34, true)
  await key('Home', 36)
  for (let i = 0; i < 3; i++) await UP()
  s = await state()
  assert.equal(s.title, 'January 2026')
  assert.equal(s.stops, 1)
})

test('previous and next turn the month; an outside day is chosen where it stands; a reset puts the first day back', { timeout: 60_000 }, async () => {
  await mount({ month: '2026-01' }, { mode: 'single', selected: '2026-01-12', name: 'date' })
  await press('[id$=".m0next"]')
  assert.deepEqual([(await state()).title, (await state()).weeks], ['February 2026', 4])
  await press('[id$=".m0next"]')
  await press('[id$=".m0next"]')
  await press('[id$=".m0next"]')
  await press('[id$=".m0prev"]')
  assert.equal((await state()).title, 'April 2026')
  await press(at('2026-05-01'))
  let s = await state()
  assert.deepEqual([s.title, s.value, s.focus], ['April 2026', '2026-05-01', '2026-05-01'])
  await page.eval('document.querySelector("form").reset()')
  s = await state()
  assert.equal(s.value, '2026-01-12')
})

test('a range: two presses, two months, a press inside moves the end, booked days are passed over', { timeout: 60_000 }, async () => {
  await mount({ month: '2026-01', months: 2, mode: 'range' }, { mode: 'range', month: '2026-01', booked: '2026-01-08,2026-01-09', name: 'stay' })
  await press(at('2026-01-27'))
  await press(at('2026-02-03'))
  let s = await state()
  assert.equal(s.value, '2026-01-27/2026-02-03')
  assert.equal(s.chosen.length, 8)
  assert.equal(s.title, 'January 2026 | February 2026')
  await press(at('2026-01-30'))
  assert.equal((await state()).value, '2026-01-27/2026-01-30')
  await press('[data-day="2026-01-08"] button')
  assert.equal((await state()).value, '2026-01-27/2026-01-30')
  await press(at('2026-01-07'))
  assert.equal((await state()).value, '2026-01-07/2026-01-30')
  await RIGHT()
  assert.equal((await state()).focus, '2026-01-10')
})

test('multiple days add and come off', { timeout: 60_000 }, async () => {
  await mount({ month: '2026-01', mode: 'multiple' }, { mode: 'multiple', month: '2026-01', name: 'days' })
  await press(at('2026-01-20'))
  await press(at('2026-01-05'))
  assert.equal((await state()).value, '2026-01-05,2026-01-20')
  await press(at('2026-01-20'))
  assert.equal((await state()).value, '2026-01-05')
})

test('dropdowns: the selects turn month and year, and the year they end at stops the next button', { timeout: 60_000 }, async () => {
  await mount({ month: '2026-01', caption: 'dropdown' }, { month: '2026-01' })
  const set = (i: number, v: number) => page.eval(`(() => { const s = document.querySelectorAll('select')[${i}]; s.value = '${v}'; s.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
  await set(0, 3)
  await set(1, 2000)
  assert.equal((await state()).title, 'March 2000')
  assert.equal(await page.eval(`document.querySelector('[id$=".m0mmt"]').textContent + ' ' + document.querySelector('[id$=".m0yyt"]').textContent`), 'Mar 2000')
  const year = new Date().getFullYear()
  await set(1, year)
  await set(0, 12)
  assert.equal(await page.eval(`document.querySelector('[id$=".m0next"]').getAttribute('aria-disabled')`), 'true')
  await press('[id$=".m0next"]')
  assert.equal((await state()).title, `December ${year}`)
})

test('right to left: the left arrow is the next day', { timeout: 60_000 }, async () => {
  await mount({ month: '2026-01', locale: 'ar-SA', rtl: 'mirror' }, { locale: 'ar-SA', rtl: 'mirror', month: '2026-01' })
  await press(at('2026-01-14'))
  await LEFT()
  assert.equal((await state()).focus, '2026-01-15')
  // drawn mirrored: the module turns nothing
  assert.equal(await page.eval(`document.querySelectorAll('[dir=rtl]:not(th [dir=rtl])').length`), 0)
})

test('the Persian calendar: its own months, from Saturday', { timeout: 60_000 }, async () => {
  await mount({ month: '2025-06', calendar: 'persian', selected: '2025-06-12' }, { calendar: 'persian', selected: '2025-06-12' })
  assert.equal((await state()).title, 'خرداد ۱۴۰۴')
  await press('[id$=".m0next"]')
  assert.equal((await state()).title, 'تیر ۱۴۰۴')
})

test('the module takes its listeners back', { timeout: 60_000 }, async () => {
  await mount({ month: '2026-01' }, { month: '2026-01' })
  await page.eval('window.off(); true')
  await press('[id$=".m0next"]')
  assert.equal((await state()).title, 'January 2026')
})

test('keyboard and screen reader: hidden days and swatches take no focus and are not in the tree; a day is named by its full date', { timeout: 60_000 }, async () => {
  await mount({ month: '2026-01', months: 2, mode: 'range', booked: ['2026-01-08'] }, { mode: 'range', month: '2026-01', booked: '2026-01-08' })
  const names = async () => ((await page.send('Accessibility.getFullAXTree')) as { nodes: { ignored: boolean; role?: { value: string }; name?: { value: string } }[] }).nodes.filter((n) => !n.ignored && n.role?.value === 'button').map((n) => n.name!.value)
  const check = async (title: string) => {
    const all = await names()
    // two nav buttons and one button a day of the two months shown, January's four days of December too, as live draws them
    assert.equal(all.length, 2 + 4 + 31 + 28, `${title}: ${all.join(' | ')}`)
    assert.ok(all.includes('Thursday, January 8, 2026'), `${title}: ${all.slice(0, 12).join(' | ')}`)
    assert.ok(!all.includes('1'), 'a swatch is read out')
    const focusable = await page.eval<number>(`[...document.querySelectorAll('button')].filter((b) => { b.focus(); return document.activeElement === b && (b.closest('[id$=".sw"]') || !b.getClientRects().length) }).length`)
    assert.equal(focusable, 0)
  }
  await check('as mounted')
  await press('[id$=".m1next"]')
  await press('[id$=".m0prev"]')
  await check('after turning the month and back')
})

// the module gives a day the classes of a hidden swatch: should core ever rename or merge them away, a look is lost here
test('each swatch is a look of its own, and a chosen day computes as the one drawn chosen', { timeout: 60_000 }, async () => {
  const seen = () =>
    page.eval<Record<string, string>>(`Object.fromEntries([...document.querySelectorAll('[id$=".sw"] > *')].map((box) => {
      const of = (e) => { const s = getComputedStyle(e); return [s.backgroundColor, s.color, s.borderRadius, s.opacity, s.textDecorationLine, s.display].join() }
      return [box.id.split('.sw')[1].slice(0, -1), of(box) + ';' + of(box.querySelector('button'))]
    }))`)
  await mount({ month: '2026-01', mode: 'range', caption: 'dropdown', booked: ['2026-01-08'] }, { mode: 'range', month: '2026-01', booked: '2026-01-08' })
  const looks = await seen()
  assert.equal(Object.keys(looks).length, 12)
  assert.equal(new Set(Object.values(looks)).size, 12, JSON.stringify(looks, null, 1))
  await press(at('2026-01-20'))
  await press(at('2026-01-22'))
  // the box and the button together: the two ends of a range wear one button class and two box classes
  const worn = await page.eval(`['20', '21', '22'].map((d) => { const e = document.querySelector('[data-day="2026-01-' + d + '"] button'); return [...document.querySelectorAll('[id$=".sw"] > *')].find((x) => x.className === e.parentElement.className && x.querySelector('button').className === e.className)?.id.split('.sw')[1] })`)
  assert.deepEqual(worn, ['fromx', 'midx', 'tox'])
})

test('forced colours drop the fills: a chosen day and a range still have an edge, and keyboard focus an outline', { timeout: 60_000 }, async () => {
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] })
  try {
    await mount({ month: '2026-01', mode: 'range', selected: '2026-01-12/2026-01-14' }, { mode: 'range', month: '2026-01', selected: '2026-01-12/2026-01-14' })
    const edge = (day: string) => page.eval<string>(`(() => { const s = getComputedStyle(document.querySelector('[data-day="${day}"] button')); return s.borderTopWidth + ' ' + (s.borderTopColor !== 'rgba(0, 0, 0, 0)') })()`)
    for (const day of ['2026-01-12', '2026-01-13', '2026-01-14']) assert.equal(await edge(day), '1px true', day)
    assert.equal(await edge('2026-01-20'), '0px true')
    await press(at('2026-01-20'))
    await RIGHT()
    assert.notEqual(await page.eval(`getComputedStyle(document.activeElement).outlineStyle`), 'none')
  } finally {
    await page.send('Emulation.setEmulatedMedia', { features: [] })
  }
})

// what the tree draws is the first state the module shows
for (const style of ['new-york', 'nova', 'rhea'] as const)
  test(`${style}: nothing moves or changes its look when the module starts, in every look of the block`, { timeout: 120_000 }, async () => {
    for (const look of calendarKit(style).looks!.filter((l) => l.id !== 'default')) {
      const site = emptySite('Ada', ui.looks!.find((l) => l.id === 'shadcn-neutral')!)
      // as a site gets it: without the optional date field
      const placed = insertBlock(registry, 'shadcn.calendar', look.id, 'cal')
      assert.ok(placed.ok)
      // a look that follows the visitor's date is unseen until the module runs: here it has a date of its own, so that the two states compare
      let root = placed.root
      const island = () => root.children!.find((n) => n.kind === 'island')!
      if (island().style!.base!.opacity === 0)
        for (const [key, value] of [['month', '2026-01'], ...(look.id === 'basic' ? [] : [['selected', '2026-01-12']])]) {
          const set = applySetting(registry, root, key, value)
          assert.ok(set.ok)
          root = set.root
        }
      site.pages[0].root.children = [root]
      const r = compilePage(site, 'home', { registry, limits: { css: false } })
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      const file = join(dir, `${++n}.html`)
      await writeFile(file, r.html.replace(/<script[\s\S]*?<\/script>/g, ''))
      await page.send('Page.navigate', { url: pathToFileURL(file).href })
      for (let i = 0; i < 100 && !(await page.eval<boolean>(`location.href.endsWith('/${n}.html') && document.readyState === 'complete'`).catch(() => false)); i++) await new Promise((res) => setTimeout(res, 50))
      const seen = () =>
        page.eval<string[]>(`[...document.querySelectorAll('[data-i] [id]')].map((e) => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return [e.id.split('.').pop().replace(/^w-/, ''), ...[b.x, b.y, b.width, b.height].map((v) => Math.round(v)), s.backgroundColor, s.color, s.opacity, e.childElementCount ? '' : e.textContent.trim()].join(' ') })`)
      await page.eval(`(() => { for (const e of document.querySelectorAll('[id^="w-"]')) e.id = 'w-t.' + e.id.slice(2); return true })()`)
      const before = await seen()
      await page.eval(`(() => { ${MODULE}
        M.default(document.querySelector('[data-i]'), ${JSON.stringify(island().props!.settings)}); return true })()`)
      await new Promise((res) => setTimeout(res, 400))
      const after = await seen()
      assert.deepEqual(after.filter((l) => !before.includes(l)), [], `${look.id}: was\n${before.filter((l) => !after.includes(l)).slice(0, 8).join('\n')}`)
    }
  })

// right to left is in the tree: the first day stands at the right without script, and is still read first
test('right to left: drawn mirrored, read in order, the same before and after the module runs', { timeout: 60_000 }, async () => {
  await mount({ month: '2025-06', calendar: 'persian', rtl: 'mirror' }, { calendar: 'persian', month: '2025-06', rtl: 'mirror' })
  const xs = await page.eval<number[]>(`[...document.querySelectorAll('[id$=".m0w0c0"], [id$=".m0w0c6"], [id$=".m0h0"], [id$=".m0h6"]')].map((e) => e.getBoundingClientRect().x)`)
  assert.ok(xs[0] > xs[1] && xs[2] > xs[3], xs.join())
  const tree = ((await page.send('Accessibility.getFullAXTree')) as { nodes: { ignored: boolean; role?: { value: string }; name?: { value: string } }[] }).nodes.filter((n) => !n.ignored)
  const roles = new Set(tree.map((n) => n.role?.value))
  assert.ok(roles.has('row') && (roles.has('gridcell') || roles.has('cell')), [...roles].join())
  const days = tree.filter((n) => n.role?.value === 'button' && /۱۴۰۴/.test(n.name?.value ?? ''))
  // the first two read out are the first two days of the week drawn
  const first = await page.eval<string[]>(`[0, 1].map((k) => document.querySelector('[id$=".m0w0d' + k + '"]').getAttribute('aria-label'))`)
  assert.deepEqual(days.slice(0, 2).map((n) => n.name!.value), first)
})

test('the time fields: the clock is drawing only, no screen reader hears it', { timeout: 60_000 }, async () => {
  const site = emptySite('Ada', ui.looks!.find((l) => l.id === 'shadcn-neutral')!)
  const inserted = insertBlock(registry, 'shadcn.calendar', 'time', 'cal')
  assert.ok(inserted.ok)
  site.pages[0].root.children = [inserted.root]
  const r = compilePage(site, 'home', { registry, limits: { css: false } })
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  const file = join(dir, `${++n}.html`)
  await writeFile(file, r.html.replace(/<script[\s\S]*?<\/script>/g, ''))
  await page.send('Page.navigate', { url: pathToFileURL(file).href })
  for (let i = 0; i < 100 && !(await page.eval<boolean>(`location.href.endsWith('/${n}.html') && document.readyState === 'complete'`).catch(() => false)); i++) await new Promise((res) => setTimeout(res, 50))
  const names = ((await page.send('Accessibility.getFullAXTree')) as { nodes: { ignored: boolean; name?: { value: string } }[] }).nodes.filter((x) => !x.ignored).map((x) => x.name?.value ?? '')
  assert.ok(names.includes('Start Time'), names.join())
  assert.deepEqual(names.filter((x) => /clock/i.test(x)), [])
})

// February 2026 has four weeks, April five, August six: five are kept, and the card then takes the month's own height
for (const [month, weeks, at] of [['February', 4, '2026-02-15T12:00:00'], ['April', 5, '2026-04-15T12:00:00'], ['August', 6, '2026-08-15T12:00:00']] as const)
test(`a blank month of ${weeks} weeks: unseen until the module sets it; the date field is the one posted, and can be required`, { timeout: 60_000 }, async () => {
  const site = emptySite('Ada', ui.looks!.find((l) => l.id === 'shadcn-neutral')!)
  const inserted = insertBlock(registry, 'shadcn.calendar', 'default', 'cal')
  assert.ok(inserted.ok)
  let root = inserted.root
  for (const [key, value] of [['posts', 'yes'], ['name', 'day'], ['required', true]] as const) {
    const set = applySetting(registry, root, key, value)
    assert.ok(set.ok, `${key}: ${set.ok ? '' : JSON.stringify(set.problems)}`)
    root = set.root
  }
  assert.ok(isAsInserted(registry, root), 'the block is edited, so culm check has no allow for its tap targets')
  site.pages[0].root.children = [{ id: 'fm', kind: 'form', name: 'Form', slot: {}, props: { formId: 'f' }, children: [root] }, { id: 'after', kind: 'text', name: 'After', slot: {}, props: { level: 'p', runs: [{ text: 'after' }] } }]
  const r = compilePage(site, 'home', { registry, limits: { css: false } })
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  const file = join(dir, `${++n}.html`)
  await writeFile(file, r.html.replace(/<script[\s\S]*?<\/script>/g, ''))
  await page.send('Page.navigate', { url: pathToFileURL(file).href })
  for (let i = 0; i < 100 && !(await page.eval<boolean>(`location.href.endsWith('/${n}.html') && document.readyState === 'complete'`).catch(() => false)); i++) await new Promise((res) => setTimeout(res, 50))
  const seen = () =>
    page.eval<{ shown: string; field: string; after: number; valid: boolean; title: string; value: string; required: boolean }>(`(() => { const el = document.querySelector('[data-i]'); const input = el.parentElement.querySelector('input[type=date]'); return {
      shown: getComputedStyle(el).opacity, field: getComputedStyle(input.closest('label')).opacity, required: input.required, valid: input.form.checkValidity(), value: input.value,
      after: Math.round(document.querySelector('[data-i]').closest('form').nextElementSibling.getBoundingClientRect().y), title: el.querySelector('table').getAttribute('aria-label') ?? '' } })()`)
  const before = await seen()
  assert.deepEqual([before.shown, before.field, before.required, before.valid], ['0', '1', true, false])
  await page.eval(`(() => { ${MODULE}
    const el = document.querySelector('[data-i]'); for (const e of el.querySelectorAll('[id^="w-"]')) e.id = 'w-t.' + e.id.slice(2)
    ${clock(at)}; M.default(el, ${JSON.stringify(root.children!.find((n) => n.kind === 'island')!.props!.settings)}); return true })()`)
  const after = await seen()
  assert.equal(after.title, `${month} 2026`)
  const row = await page.eval<number>(`document.querySelectorAll('[data-i] tr')[1].getBoundingClientRect().height`)
  assert.deepEqual([after.shown, after.field, after.after - before.after, after.valid], ['1', '0', Math.round((weeks - 5) * row), false])
  await press('[data-i] td[data-day] button[tabindex="0"]')
  const chosen = await seen()
  assert.deepEqual([chosen.valid, chosen.value.length], [true, 10])
})

// shadcn's demos follow the visitor's date: `today`, a day of this month, a day of this year. The zone is west of UTC, where a date read as UTC is tomorrow's in the evening
test('relative dates: the visitor\u2019s own day is chosen and posted, on both sides of midnight; a day the month lacks chooses nothing', { timeout: 60_000 }, async () => {
  await page.send('Emulation.setTimezoneOverride', { timezoneId: 'America/Los_Angeles' })
  const posted = async (at: string, settings: Record<string, unknown>) => {
    await mount({ month: '2026-04' }, { name: 'd', ...settings }, clock(at))
    return page.eval<string>(`document.querySelector('[data-i] ~ label input').value`)
  }
  try {
    assert.equal(await posted('2026-03-01T07:59:59Z', { selected: 'today' }), '2026-02-28')
    assert.equal((await state()).title, 'February 2026')
    assert.equal(await posted('2026-03-01T08:00:01Z', { selected: 'today' }), '2026-03-01')
    assert.equal(await posted('2026-04-10T12:00:00', { selected: '12' }), '2026-04-12')
    assert.equal(await posted('2026-04-10T12:00:00', { selected: '02-12', month: 'today' }), '2026-02-12')
    assert.equal((await state()).title, 'April 2026')
    assert.equal(await posted('2026-04-10T12:00:00', { mode: 'range', selected: '01-12/02-11' }), '2026-01-12/2026-02-11')
    for (const selected of ['31', '02-30']) {
      assert.equal(await posted('2026-04-10T12:00:00', { selected }), '', selected)
      assert.deepEqual([(await state()).title, (await state()).chosen], ['April 2026', []], selected)
    }
    assert.equal(await posted('2026-04-10T12:00:00', { selected: '12', min: 'today', max: '20' }), '2026-04-12')
    const off = await page.eval<string[]>(`['2026-04-09', '2026-04-10', '2026-04-20', '2026-04-21'].filter((d) => document.querySelector('[data-day="' + d + '"] button').disabled)`)
    assert.deepEqual(off, ['2026-04-09', '2026-04-21'])
  } finally {
    await page.send('Emulation.setTimezoneOverride', { timezoneId: '' })
  }
})

// the reviewer's six faults that no test saw (2026-12-28): each of these fails with its fault
const isoNow = (plus = 0) => page.eval<string>(`(() => { const d = new Date(); d.setDate(d.getDate() + ${plus}); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-') })()`)
const named = (start: string) => page.eval<string[]>(`[...document.querySelectorAll('td[data-day]')].filter((c) => c.querySelector('button').getAttribute('aria-label').startsWith('${start}')).map((c) => c.dataset.day)`)

test('today is today: its fill, and the word before its name', { timeout: 60_000 }, async () => {
  const month = iso(new Date()).slice(0, 7)
  await mount({ month }, { month })
  const now = await isoNow()
  assert.deepEqual(await named('Today, '), [now])
  const fill = (day: string) => page.eval<string>(`getComputedStyle(document.querySelector('[data-day="${day}"] > *')).backgroundColor`)
  assert.notEqual(await fill(now), await fill(await isoNow(-1)))
  assert.equal(await fill(await isoNow(-1)), 'rgba(0, 0, 0, 0)')
})

test('a chosen day says so in its name, and no other day does', { timeout: 60_000 }, async () => {
  await mount({ month: '2026-01' }, { month: '2026-01', selected: '2026-01-12' })
  const chosen = () => page.eval<string[]>(`[...document.querySelectorAll('td[data-day] button')].filter((b) => b.getAttribute('aria-label').endsWith(', selected')).map((b) => b.parentElement.closest('td').dataset.day)`)
  assert.deepEqual(await chosen(), ['2026-01-12'])
  await press(at('2026-01-20'))
  assert.deepEqual(await chosen(), ['2026-01-20'])
})

test('today is announced as selected only when it is chosen', { timeout: 60_000 }, async () => {
  const month = iso(new Date()).slice(0, 7)
  await mount({ month }, { month })
  const now = await isoNow()
  const name = () => page.eval<string>(`document.querySelector('[data-day="${now}"] button').getAttribute('aria-label')`)
  assert.ok((await name()).startsWith('Today, '))
  assert.ok(!(await name()).endsWith(', selected'), await name())
  await press(at(now))
  assert.ok((await name()).endsWith(', selected'), await name())
})

test('a preset chooses that many days from today', { timeout: 60_000 }, async () => {
  await mount({ month: '2026-01' }, { month: '2026-01' })
  await page.eval(`document.querySelector('[data-i]').insertAdjacentHTML('beforeend', [0, 1, 2, 3, 4].map((i) => '<button type="button" id="x.pre' + i + '">' + i + '</button>').join('')), true`)
  for (const [i, days] of [[0, 0], [1, 1], [2, 3], [3, 7], [4, 14]]) {
    await press(`[id="x.pre${i}"]`)
    assert.deepEqual((await state()).chosen, [await isoNow(days)], `preset ${i}`)
  }
})

test('a month turned: its week numbers, and the month is announced', { timeout: 60_000 }, async () => {
  await mount({ month: '2026-01', weekNumbers: true }, { month: '2026-01' })
  const numbers = () => page.eval<string[]>(`[...document.querySelectorAll('[id$="nt"]')].filter((e) => /m0w\\dnt$/.test(e.id) && e.getClientRects().length).map((e) => e.textContent)`)
  assert.deepEqual(await numbers(), ['01', '02', '03', '04', '05'])
  await press('[id$=".m0next"]')
  assert.deepEqual(await numbers(), ['06', '07', '08', '09'])
  assert.equal(await page.eval(`document.querySelector('[id$=".m0cap"]').getAttribute('aria-live')`), 'polite')
})
