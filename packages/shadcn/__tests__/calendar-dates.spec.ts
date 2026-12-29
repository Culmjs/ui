// The calendar's arithmetic (src/islands/lib/dates.ts): Gregorian and Persian months from `Intl`, react-day-picker's week numbers and range presses.
import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, plan, type Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { STYLES } from '../src/styles/index.ts'
import { addMonths, dayKind, grid, heads, iso, localeOf, mark, monthStart, parseIso, pick, pickedText, resolve, shiftMonths, title, weekNumber, type Cal, type Picked } from '../src/islands/lib/dates.ts'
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
  const opacity = (look: string) => calendarKit('nova').looks.find((l) => l.id === look)!.tree.children!.find((n) => n.kind === 'island')!.style!.base!.opacity
  assert.equal(opacity('default'), 0)
  for (const look of ['basic', 'demo', 'presets', 'time', 'rtl']) assert.equal(opacity(look), 0, look)
  assert.equal(opacity('range'), undefined)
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

// core takes 12 levels: the page, a section, a box and the form are 4, so a calendar has 8, the date field's column among them
test('a card\u2019s form takes every look with one month, and none with two, in every style', () => {
  for (const style of STYLES) {
    const registry = createRegistry()
    const ui = makePlugin(style)
    registry.use(ui)
    for (const look of ui.blocks!.find((b) => b.id === 'shadcn.calendar')!.looks) {
      for (const months of ['1', '2']) {
        const inserted = insertBlock(registry, 'shadcn.calendar', look.id, 'cal')
        assert.ok(inserted.ok)
        let root = inserted.root
        for (const [key, value] of [['posts', 'yes'], ['months', months]]) {
          const set = applySetting(registry, root, key, value)
          assert.ok(set.ok)
          root = set.root
        }
        const hold = (id: string, kind: Node['kind'], child: Node, props?: Node['props']): Node => ({ id, kind, name: id, slot: {}, style: { base: {} }, ...(props && { props }), children: [child] })
        // shadcn's own card, the form where a card's form belongs: in its content
        const card = insertBlock(registry, 'shadcn.card', ui.blocks!.find((b) => b.id === 'shadcn.card')!.looks[0].id, 'card')
        assert.ok(card.ok)
        card.root.children!.find((n) => n.id === 'card.content')!.children = [hold('fm', 'form', root, { formId: 'f' })]
        const site = emptySite('Ada', ui.looks![0])
        site.pages[0].root.children = [hold('sec', 'box', card.root)]
        const page = compilePage(site, 'home', { registry, limits: { css: false } })
        // two months are two levels more: over the 12 core allows (README)
        if (months === '1') assert.ok(page.ok, `${style} ${look.id}: ${page.ok ? '' : page.problems[0].message}`)
        else assert.match(page.ok ? 'it builds' : page.problems[0].message, /nested more than 12 deep/, `${style} ${look.id}, 2 months`)
      }
    }
  }
})

test('an owner\u2019s edit of the form field name: core refuses a name with a space, takes startDate, and an empty value clears it', () => {
  const registry = createRegistry()
  const ui = makePlugin('new-york')
  registry.use(ui)
  const inserted = insertBlock(registry, 'shadcn.calendar', 'default', 'cal')
  assert.ok(inserted.ok)
  const posting = applySetting(registry, inserted.root, 'posts', 'yes')
  assert.ok(posting.ok)
  const site = emptySite('Ada', ui.looks![0])
  site.pages[0].root.children = [{ id: 'fm', kind: 'form', name: 'Form', slot: {}, props: { formId: 'f' }, children: [posting.root] }]
  const named = (doc: typeof site, value: string) => plan(doc, registry, { site: 's', baseRevision: 0, key: value || 'none', ops: [{ op: 'setBlockSetting', tree: { page: 'home' }, id: 'cal', key: 'name', value } as never] })
  const post = (doc: typeof site) => (doc.pages[0].root.children![0].children![0].children!.find((n) => n.kind === 'field')!.props as { post?: string }).post
  const refused = named(site, 'My fruit')
  assert.ok(!refused.ok)
  assert.match(refused.problems[0].message, /post name is a lower-case letter/)
  const taken = named(site, 'startDate')
  assert.ok(taken.ok)
  assert.equal(post(taken.doc), 'startDate')
  const cleared = named(taken.doc, '')
  assert.ok(cleared.ok, cleared.ok ? '' : cleared.problems[0].message)
  assert.equal(post(cleared.doc), undefined)
})

test('own dates that run backwards end next month where they name a day alone, next year where they name a month', () => {
  const end = (settings: Record<string, unknown>) => {
    const s = { ...settings }
    resolve(s, '2026-12-10')
    return [s.selected, s.min, s.max]
  }
  assert.deepEqual(end({ selected: '28/03' }), ['2026-12-28/2027-01-03', undefined, undefined])
  assert.deepEqual(end({ selected: '12-28/01-03' }), ['2026-12-28/2027-01-03', undefined, undefined])
  assert.deepEqual(end({ min: '20', max: '5' }), [undefined, '2026-12-20', '2027-01-05'])
  // written with a year, backwards stays as written
  assert.deepEqual(end({ selected: '2026-12-28/2026-01-03' }), ['2026-12-28/2026-01-03', undefined, undefined])
})

test('every look stands in a box in a column section, in every style', () => {
  for (const style of STYLES) {
    const registry = createRegistry()
    const ui = makePlugin(style)
    registry.use(ui)
    for (const look of ui.blocks!.find((b) => b.id === 'shadcn.calendar')!.looks) {
      const inserted = insertBlock(registry, 'shadcn.calendar', look.id, 'cal')
      assert.ok(inserted.ok)
      const site = emptySite('Ada', ui.looks![0])
      const box = (id: string, kind: 'box' | 'column', child: Node): Node => ({ id, kind, name: id, slot: {}, style: { base: {} }, children: [child] })
      site.pages[0].root.children = [box('sec', 'column', box('bx', 'box', inserted.root))]
      const page = compilePage(site, 'home', { registry, limits: { css: false } })
      assert.ok(page.ok, `${style} ${look.id}: ${page.ok ? '' : page.problems[0].message}`)
    }
  }
})
