// Every visible word and accessible name of a chart is the author's: a setting sets it or the data gives it. The test changes every setting of every chart block to a sentinel (and the data to rows of sentinel labels) and finds the words that are still the demo's. What is left must be on FIXED below, each with its reason (words of the kit's own controls, not of the demo).
import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, createRegistry, insertBlock, readSettings, type Node } from '@culmjs/core'
import { LUCIDE } from '../src/blocks/icon-shape.ts'
import ui from '../src/index.ts'
import { boundsOf, ROWS } from '../src/blocks/chart-rows.ts'

const registry = createRegistry()
registry.use(ui)

/** Words a person reads or a screen reader hears: text runs, mark labels and shape names, hidden or not (a tooltip, a menu and the table are shown at times, or read by a screen reader). */
function words(root: Node): string[] {
  const out: string[] = []
  const walk = (n: Node) => {
    const p = n.props as { runs?: { text?: string }[]; marks?: { label?: string }[]; label?: string } | undefined
    if (n.id.endsWith('data') && (n.style?.base as { hidden?: boolean } | undefined)?.hidden) return // the text the data was understood as: storage, not words
    if (n.id.endsWith('tipwords')) return
    p?.runs?.forEach((r) => r.text && out.push(r.text))
    p?.marks?.forEach((m) => m.label && out.push(m.label))
    if (p?.label) out.push(p.label)
    if (n.kind === 'button' && n.name) out.push(n.name)
    n.children?.forEach(walk)
  }
  walk(root)
  return out.flatMap((w) => w.split(/[\n,.:;]| {2,}/)).map((w) => w.trim()).filter((w) => w && !/^[\d\s.,/%$-]+$/.test(w))
}

/** The kit's own words in a control, not the demo's: the Select of the area and pie cards (its ranges are computed from the data's days), and its transparent button's name. */
const FIXED = /^(The numbers are in the data table after it|\d+ (rows?|axes|sectors?|bars?|stacked values?)|Last 3 months|Last 30 days|Last 7 days|Last \d+ days|Choose the (month|days)|Trending (up|down)|Item|[A-Za-z ]*(chart|Chart))$/ // `Item`: the Select's menu items' role name; `… chart`: what the chart is (the spoken name's first words). An icon is decoration and has no name (review I7)

const SENTINEL = (row: (typeof ROWS)[number]) => {
  const b = boundsOf(row)
  const n = b.rows[0] === b.rows[1] ? b.rows[0] : Math.max(b.rows[0], row.type === 'radar' ? 4 : 5)
  const s = b.series[0]
  const dated = row.type === 'interactive'
  return [['Lq', ...Array.from({ length: s }, (_, k) => `Zs${k + 1}`)].join(','), ...Array.from({ length: n }, (_, i) => [dated ? `2025-02-${String(i + 1).padStart(2, '0')}` : `Zl${i + 1}`, ...Array.from({ length: s }, (_, k) => 10 + i * 3 + k)].join(','))].join('\n')
}

for (const row of ROWS) {
  test(`${row.name}: no visible word or name is left that no setting or the data gives`, () => {
    const id = `shadcn.${row.name}`
    const r0 = insertBlock(registry, id, 'default', 'c1')
    assert.ok(r0.ok)
    const before = new Set(words(r0.root))
    let root = r0.root
    const set = (k: string, v: string) => { const a = applySetting(registry, root, k, v); assert.ok(a.ok, `${id}.${k}: ${JSON.stringify(a)}`); root = a.root }
    const keys = new Set(registry.block(id)!.settings.map((s) => s.key))
    set('title', 'Zt'); set('description', 'Zd'); set('data', SENTINEL(row))
    for (const k of ['footer1', 'footer2', 'unit', 'total', 'label']) if (keys.has(k)) set(k, `Z${k}`)
    const left = [...new Set(words(root))].filter((w) => before.has(w) && !FIXED.test(w))
    assert.deepEqual(left, [], `${id}: words no setting changes: ${left.join(' | ')}`)
  })
}

test('footer: each line and the arrow are settings; an empty line is no row; the demo\'s words are the default', () => {
  const r = insertBlock(registry, 'shadcn.chart-bar-multiple', 'default', 'c1')
  assert.ok(r.ok)
  const w = (n: Node) => words(n).join('|')
  assert.match(w(r.root), /Trending up by 5.*Showing total visitors for the last 6 months/)
  const step = (n: Node, k: string, v: string) => { const a = applySetting(registry, n, k, v); assert.ok(a.ok, JSON.stringify(a)); return a.root }
  let n = step(r.root, 'footer1', 'Revenue is down 3%')
  n = step(n, 'trend', 'down')
  assert.match(w(n), /Revenue is down 3%/)
  assert.ok(words(n).includes('Trending down'))
  // the arrow drawn is the one that falls, not only named so
  const arrow = (x: Node) => JSON.stringify(x.children!.find((c) => c.id.endsWith('foot'))!.children![0].children![1].props)
  assert.ok(arrow(n).includes(LUCIDE['trending-down'].d) && !arrow(n).includes(LUCIDE['trending-up'].d), 'the down arrow')
  assert.ok(arrow(r.root).includes(LUCIDE['trending-up'].d), 'the demo\'s up arrow')
  // emptying the first line keeps the arrow for when its words come back
  const back = step(step(n, 'footer1', ''), 'footer1', 'Again')
  assert.equal(readSettings(registry, back).trend, 'down')
  assert.ok(arrow(back).includes(LUCIDE['trending-down'].d))
  assert.equal(readSettings(registry, step(n, 'footer1', '')).trend, 'down', 'and reads it meanwhile')
  n = step(n, 'footer2', '')
  assert.equal(n.children!.find((c) => c.id.endsWith('foot'))!.children!.length, 1, 'an empty line removes its row')
  n = step(n, 'footer1', '')
  assert.equal(n.children!.some((c) => c.id.endsWith('foot')), false, 'no line, no footer')
  n = step(n, 'footer2', 'Back again')
  assert.match(w(n), /Back again/)
  n = step(n, 'trend', 'none')
  n = step(n, 'footer1', 'First')
  assert.ok(!words(n).includes('Trending up') && !words(n).includes('Trending down'), 'no arrow')
  // the data changes and the footer stays the author's
  n = step(n, 'data', 'A,1,2\nB,3,4')
  assert.match(w(n), /First/)
})

test('tooltip words (unit, total, label) survive a change of data', () => {
  const r = insertBlock(registry, 'shadcn.chart-tooltip-advanced', 'default', 'c1')
  assert.ok(r.ok)
  let a = applySetting(registry, r.root, 'unit', 'min'); assert.ok(a.ok)
  a = applySetting(registry, a.root, 'total', 'Sum'); assert.ok(a.ok)
  a = applySetting(registry, a.root, 'data', '2025-01-01,1,2\n2025-01-02,3,4\n2025-01-03,5,6'); assert.ok(a.ok)
  const w = words(a.root).join('|')
  assert.ok(w.includes('min') && w.includes('Sum') && !w.includes('kcal') && !w.includes('Total'), w.slice(0, 200))
})

test('every guide is 500 characters or fewer, and every chart has its data table in the page for a screen reader (out of sight, not display:none)', () => {
  for (const b of ui.blocks!.filter((x) => x.id.startsWith('shadcn.chart-'))) assert.ok((b.guide ?? '').length <= 500, `${b.id}: guide of ${b.guide!.length}`)
  for (const row of ROWS) {
    const r = insertBlock(registry, `shadcn.${row.name}`, 'default', 'c1')
    assert.ok(r.ok)
    const t = (function f(n: Node): Node | undefined { return n.id.endsWith('datatable') ? n : n.children?.map(f).find(Boolean) })(r.root)!
    assert.ok(t, `${row.name}: no table`)
    const base = t.style!.base as { hidden?: boolean; position?: string; width?: { n: number } }
    assert.ok(!base.hidden && base.position === 'absolute' && base.width?.n === 1, `${row.name}: the table is not a 1 px box out of the flow`)
    const shown = applySetting(registry, r.root, 'table', 'show')
    assert.ok(shown.ok)
    const t2 = (function f(n: Node): Node | undefined { return n.id.endsWith('datatable') ? n : n.children?.map(f).find(Boolean) })(shown.root)!
    assert.equal((t2.style!.base as { position?: string }).position, undefined, `${row.name}: Show draws it in the flow`)
    // review I8: it reads back as what it is
    assert.equal(readSettings(registry, r.root).table, '')
    assert.equal(readSettings(registry, shown.root).table, 'show', `${row.name}: a shown table reads back as hidden`)
  }
})

test('the month the pie shows first is a row of its own data, and reads back as the month shown (review C4, I8)', () => {
  const r = insertBlock(registry, 'shadcn.chart-pie-interactive', 'default', 'c1')
  assert.ok(r.ok)
  const step = (n: Node, k: string, v: string) => { const a = applySetting(registry, n, k, v); assert.ok(a.ok, JSON.stringify(a)); return a.root }
  // five months in the demo: a sixth is refused by name, never an empty chart
  assert.throws(() => applySetting(registry, r.root, 'active', 'row6'), /There is no row 6: the data has 5 rows \(Row 1 to Row 5\)/)
  const two = step(r.root, 'data', 'A,1\nB,2')
  assert.throws(() => applySetting(registry, two, 'active', 'row4'), /no row 4: the data has 2 rows/)
  let n = step(r.root, 'active', 'row3')
  assert.equal(readSettings(registry, n).active, 'row3')
  n = step(n, 'names', 'Guests')
  assert.equal(readSettings(registry, n).active, 'row3')
  assert.equal(readSettings(registry, step(n, 'data', 'A,1\nB,2')).active, 'row2', 'fewer rows: the last one')
})

test('an arrow that is not up, down or none is refused', () => {
  const r = insertBlock(registry, 'shadcn.chart-bar-multiple', 'default', 'c1')
  assert.ok(r.ok)
  assert.equal(applySetting(registry, r.root, 'trend', 'sideways').ok, false)
})

test('the area card calls its ranges days, so it takes only days (review I6)', () => {
  const r = insertBlock(registry, 'shadcn.chart-area-interactive', 'default', 'c1')
  assert.ok(r.ok)
  assert.throws(() => applySetting(registry, r.root, 'data', 'Month 1,1,2\nMonth 2,3,4'), /Line 1: "Month 1" is not a date/)
  assert.throws(() => applySetting(registry, r.root, 'data', '2024-01-01,1,2\n2024-02-01,3,4'), /Fewer than 2 rows fall in the last 7 days/)
  assert.throws(() => applySetting(registry, r.root, 'data', '2024-01-02,1,2\n2024-01-01,3,4'), /date order/)
})

test('dates of more than one year say the year on the axis (review I5)', () => {
  for (const name of ['chart-bar-default', 'chart-bar-interactive']) {
    const r = insertBlock(registry, `shadcn.${name}`, 'default', 'c1')
    assert.ok(r.ok)
    const a = applySetting(registry, r.root, 'data', name === 'chart-bar-default' ? '2022-12-31,1\n2023-12-31,2\n2024-12-31,3' : '2022-12-31,1,2\n2023-12-31,3,4\n2024-12-31,5,6')
    assert.ok(a.ok)
    assert.ok(JSON.stringify(a.root).includes('Dec 31, 2023'), name)
  }
})

test('a tooltip says a small value as it is, not 0', () => {
  const r = insertBlock(registry, 'shadcn.chart-bar-default', 'default', 'c1')
  assert.ok(r.ok)
  const a = applySetting(registry, r.root, 'data', 'A,0.0004\nB,0.0002')
  assert.ok(a.ok)
  assert.ok(JSON.stringify(a.root).includes('"0.0004"'))
})
