// Review C1, I5, I6 and I10: one table of ordinary and hostile data sets (empty, 1 to 365 rows, 1 to 5 series, zeros, equal, negative, tiny, huge, decimals, long labels, dates, missing and bad cells, spreadsheet pastes) runs through EVERY chart block. What is accepted compiles into a page and its drawing agrees with its numbers (`chart-table-checks.ts`); what is refused says why, in words, with the line or the amount. A refusal is a throw of the settings function: core reports its message and leaves the document as it was.
import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, readSettings } from '@culmjs/core'
import ui from '../src/index.ts'
import { boundsOf, ROWS } from '../src/blocks/chart-rows.ts'
import { readData, splitNames } from '../src/blocks/chart-data.ts'
import { checkDrawing } from './chart-table-checks.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const label = (i: number, kind: 'month' | 'date' | 'long' = 'month') => (kind === 'date' ? new Date(Date.UTC(2024, 3, 1 + i)).toISOString().slice(0, 10) : kind === 'long' ? `Quarter ${i + 1} of the long financial year, extended by a considerable margin` : i < 12 ? MONTHS[i] : `${MONTHS[i % 12]} ${2024 + Math.floor(i / 12)}`)
const num = (i: number, k: number, how: 'int' | 'dec' | 'equal' | 'zero' | 'tiny' | 'huge' = 'int') => ({ int: 40 + ((i * 37 + k * 71) % 260), dec: +(40 + ((i * 37 + k * 71) % 260) + 0.3737 + k * 0.0123456).toFixed(4), equal: 100, zero: 0, tiny: +(0.0001 * (1 + ((i + k) % 7))).toFixed(4), huge: 1_000_000_000 + ((i * 37 + k * 71) % 260) * 1_000_000 })[how]
const grid = (n: number, s: number, o: { how?: Parameters<typeof num>[2]; kind?: Parameters<typeof label>[1]; header?: boolean; sep?: string } = {}) => {
  const sep = o.sep ?? ','
  const body = Array.from({ length: n }, (_, i) => [label(i, o.kind), ...Array.from({ length: s }, (_, k) => num(i, k, o.how))].join(sep))
  return (o.header ? [['Label', ...Array.from({ length: s }, (_, k) => `Series ${String.fromCharCode(65 + k)}`)].join(sep), ...body] : body).join('\n')
}

/** A data set, and what it must be: `accept` (when the chart's rows and series allow it, and it fits), or `refuse` with the words the message must hold. */
type Set = { name: string; text: string; refuse?: RegExp; ordinary?: boolean }
const SETS: Set[] = [
  { name: 'empty', text: '', refuse: /no data/i },
  { name: 'blank lines', text: '\n\n  \n', refuse: /no data/i },
  ...[1, 2, 7, 12, 31, 91, 120, 365].flatMap((n) => [1, 2, 3, 5].map((s) => ({ name: `${n} rows x ${s} series`, text: grid(n, s), ordinary: true }))),
  { name: '12 rows, header row', text: grid(12, 2, { header: true }), ordinary: true },
  { name: '31 dates', text: grid(31, 2, { kind: 'date' }), ordinary: true },
  { name: '91 dates, header', text: grid(91, 2, { kind: 'date', header: true }), ordinary: true },
  ...[1, 2].flatMap((sr) => [
    { name: `zeros, ${sr} series`, text: grid(7, sr, { how: 'zero' }), ordinary: true },
    { name: `all equal, ${sr} series`, text: grid(7, sr, { how: 'equal' }), ordinary: true },
    { name: `tiny, ${sr} series`, text: grid(7, sr, { how: 'tiny' }), ordinary: true },
    { name: `huge, ${sr} series`, text: grid(7, sr, { how: 'huge' }), ordinary: true },
    { name: `decimals, ${sr} series`, text: grid(12, sr, { how: 'dec' }), ordinary: true },
    { name: `long decimals, 91 rows, ${sr} series`, text: grid(91, sr, { how: 'dec' }), ordinary: true },
  ]),
  { name: 'long labels', text: grid(12, 2, { kind: 'long' }), ordinary: true },
  { name: 'long labels, 1 series', text: grid(12, 1, { kind: 'long' }), ordinary: true },
  { name: 'tabs from a spreadsheet', text: grid(7, 2, { sep: '\t', header: true }), ordinary: true },
  { name: 'semicolons', text: grid(7, 2, { sep: ';' }), ordinary: true },
  { name: 'currency, percent, thousands', text: 'Jan,"$1,200",5%\nFeb,"$2,350.50",12%\nMar,$900,7.5%\nApr,"$1,100",9%', ordinary: true },
  { name: 'decimal commas between semicolons', text: 'Jan;12,5;3,25\nFeb;7,5;1.250,5\nMar;9;4', ordinary: true },
  { name: 'spaces as thousands', text: 'Jan,1 200\nFeb,2 350\nMar,900', ordinary: true },
  { name: 'one negative', text: 'A,5,6\nB,-3,4\nC,2,1\nD,4,4\nE,3,3', ordinary: true },
  { name: 'all negative', text: 'A,-5\nB,-3\nC,-2\nD,-4', ordinary: true },
  { name: 'missing cell', text: 'A,5,6\nB,3\nC,2,1\nD,4,4', refuse: /line 2/i },
  { name: 'empty cell', text: 'A,5,6\nB,,4\nC,2,1\nD,4,4', refuse: /line 2.*empty|line 2.*not a number/i },
  { name: 'bad cell', text: 'A,5,6\nB,3,four\nC,2,1\nD,4,4', refuse: /line 3|line 2/i },
  { name: 'infinity', text: 'A,5\nB,Infinity\nC,2\nD,4', refuse: /line 2/i },
  { name: 'over a trillion', text: 'A,5\nB,1e15\nC,2\nD,4', refuse: /line 2/i },
  { name: 'ambiguous 1,200 between semicolons', text: 'A;1,200\nB;5\nC;7\nD;8', refuse: /line 1/i },
  { name: 'prose', text: 'hello there\nnothing to see', refuse: /line|no number|series/i },
  { name: 'markup', text: '</style><script>alert(1)</script>,5\nB,6\nC,7\nD,8', ordinary: true },
]

/** The blocks with a data setting, their row and bounds. */
const BLOCKS = ROWS.map((row) => ({ row, id: `shadcn.${row.name}`, b: boundsOf(row) }))
const dataRows = (text: string) => { const r = readData(text, { rows: [1, 1e6], series: [1, 99], signed: true }, []); return r.ok ? r.data : undefined }

type Outcome = { refused: string } | { root: ReturnType<typeof insertBlock> extends infer R ? (R extends { root: infer N } ? N : never) : never }
function attempt(block: string, text: string): Outcome {
  const made = insertBlock(registry, block, 'default', 'c1')
  assert.ok(made.ok, JSON.stringify(made))
  try {
    const a = applySetting(registry, made.root, 'data', text)
    assert.ok(a.ok, `${block}: applySetting answered ${JSON.stringify(a).slice(0, 200)}`)
    return { root: a.root }
  } catch (e) {
    return { refused: (e as Error).message }
  }
}
const compile = (root: unknown) => {
  const site = emptySite('Ada', look)
  site.pages[0].root.children = [root as never]
  return compilePage(site, 'home', { registry })
}

// an ordinary set within the chart's rows and series is accepted, or refused for being too big in words (never silently, never by a break); everything accepted compiles and draws its numbers
for (const { row, id, b } of BLOCKS.filter((x) => !process.env.ONLY || x.id.includes(process.env.ONLY))) {
  test(`${id}: ${SETS.length} data sets are accepted and drawn true, or refused with the reason`, () => {
    for (const set of SETS) {
      const out = attempt(id, set.text)
      const where = `${id} / ${set.name}`
      if ('refused' in out) {
        assert.ok(out.refused.length > 12 && !/undefined|NaN|\[object|Error:/.test(out.refused), `${where}: the refusal does not say why: ${JSON.stringify(out.refused)}`)
        if (set.refuse) { assert.match(out.refused, set.refuse, `${where}: ${out.refused}`); continue }
        // an ordinary set is refused only for what the chart cannot draw: its rows, its series, a number under 0, or its size, and the message says which
        const d = dataRows(set.text)
        const inRows = d && d.labels.length >= b.rows[0] && d.labels.length <= b.rows[1]
        const inSeries = d && d.values.length >= b.series[0] && d.values.length <= b.series[1]
        const negative = d?.values.flat().some((v) => v < 0) && !b.signed
        const allZero = b.positive && d && !d.values[0].some((v) => v > 0)
        if (row.name === 'chart-area-interactive' && /is not a date|date order|last 7 days/.test(out.refused)) continue // it takes days only (chart-words.spec)
        if (row.names.length === 1 && /^1 rows x 2 series$/.test(set.name) && /split at its comma/.test(out.refused)) continue // one row of a one-series chart: "40,111" may be 40111 (chart-data.spec)
        if (inRows && inSeries && !negative && !allZero) assert.match(out.refused, /too much for this chart/, `${where}: refused without a reason of size: ${out.refused}`)
        else assert.match(out.refused, /rows|series|under 0|nothing to share|\bline \d|no data/i, `${where}: ${out.refused}`) // the area card: days only
        continue
      }
      assert.ok(!set.refuse, `${where}: should have been refused, was accepted`)
      const c = compile(out.root)
      assert.ok(c.ok, `${where}: accepted and the page does not compile: ${c.ok ? '' : JSON.stringify(c.problems).slice(0, 300)}`)
      // what was understood reads back, and applying it again changes nothing
      const back = readSettings(registry, out.root).data
      const text = (back as { text?: string; br?: true }[]).map((r) => ('br' in r && r.br ? '\n' : (r as { text: string }).text)).join('')
      const again = attempt(id, text)
      assert.ok('root' in again, `${where}: what was read back is refused: ${'refused' in again ? again.refused : ''}`)
      assert.deepEqual(readSettings(registry, again.root).data, back, `${where}: reading back is not stable`)
      // the drawing agrees with the numbers
      const ds = readData(text, b, row.names)
      assert.ok(ds.ok)
      // the stored text holds no names: they are the chart's own setting
      if (ds.ok) checkDrawing(row, { ...ds.data, names: splitNames(String(readSettings(registry, out.root).names)) }, out.root, where)
    }
  })
}

// the limit is on what is drawn: at the most rows a chart accepts for each series count it compiles, with the longest labels and the longest numbers too; one row more is refused in words that say what would fit (review C1)
const WORST = (n: number, s: number, i0 = 0) => Array.from({ length: n }, (_, i) => [`${'W'.repeat(39)}${i % 10}`, ...Array.from({ length: s }, (_, k) => (123456789.123456 + i * 7.77777 + k * 0.123456).toFixed(6))].join(',')).join('\n').replace(/^/, i0 ? '' : '')
const PLAINEST = (n: number, s: number) => Array.from({ length: n }, (_, i) => [label(i, 'date'), ...Array.from({ length: s }, (_, k) => num(i, k, 'dec'))].join(',')).join('\n')
for (const { id, b } of BLOCKS.filter((x) => !process.env.ONLY || x.id.includes(process.env.ONLY))) {
  test(`${id}: the largest data it accepts compiles, and one row more is refused with what would fit`, () => {
    for (let s = b.series[0]; s <= b.series[1]; s++) {
      for (const [kind, make] of [['worst-case labels and digits', WORST], ['dates and decimals', PLAINEST]] as const) {
        let n = b.rows[1]
        let out = attempt(id, make(n, s))
        // a refusal for size says how many rows fit: ask for that many
        for (let hop = 0; hop < 3 && 'refused' in out; hop++) { const up = /Up to (\d+) rows/.exec(out.refused); if (!up) break; n = Number(up[1]); out = attempt(id, make(n, s)) }
        const where = `${id} / ${s} series / ${kind}`
        if ('refused' in out) { assert.match(out.refused, /too much|rows|series|under 0|is not a date|date order/, where); continue }
        const c = compile(out.root)
        assert.ok(c.ok, `${where}: ${n} rows accepted and the page does not compile: ${c.ok ? '' : JSON.stringify(c.problems).slice(0, 300)}`)
        if (n < b.rows[1]) {
          const more = attempt(id, make(n + 1, s))
          assert.ok('refused' in more, `${where}: ${n + 1} rows were accepted after ${n} was the most`)
          assert.match((more as { refused: string }).refused, /Up to \d+ rows|Not even/, `${where}: the refusal does not say what would fit`)
        }
      }
    }
  })
}

// review I5, I7: the author names the series, from the header row and by the `names` setting, and the name is everywhere a name was: the legend, the tooltip, the table's head, the spoken name, the buttons, the middle of a donut; no name of the demo is left, and a chart with 1 or 3 series shows 1 or 3 keys (never half, never the demo's two)
const DEMO = /\b(Desktop|Mobile|Visitors|Running|Swimming)\b/
const allWords = (n: import('@culmjs/core').Node, acc: string[] = []): string[] => { const p = n.props as { runs?: { text?: string }[]; label?: string; marks?: { label?: string }[] } | undefined; p?.runs?.forEach((r) => r.text && acc.push(r.text)); if (p?.label) acc.push(p.label); p?.marks?.forEach((m) => m.label && acc.push(m.label)); n.children?.forEach((c) => allWords(c, acc)); return acc }
for (const { row, id, b } of BLOCKS.filter((x) => !process.env.ONLY || x.id.includes(process.env.ONLY))) {
  test(`${id}: the series are named by the header row and by the names setting, and the demo's names are gone`, () => {
    for (const sr of new Set([b.series[0], b.series[1]])) {
      const names = ['Revenue', 'Cost', 'Margin', 'Tax', 'Fees'].slice(0, sr)
      const n = b.rows[0] === b.rows[1] ? b.rows[0] : Math.max(b.rows[0], row.type === 'radar' ? 4 : 5)
      const text = [['Label', ...names].join(','), ...Array.from({ length: n }, (_, i) => [row.opts?.interactive === 'area' ? `2025-02-0${i + 1}` : `R${i + 1}`, ...names.map((_, k) => 10 + i * 3 + k * 7)].join(','))].join('\n')
      const out = attempt(id, text)
      assert.ok('root' in out, `${id}: ${'refused' in out ? out.refused : ''}`)
      const head = (r: import('@culmjs/core').Node) => allWords(r).filter((w) => DEMO.test(w) && !/visitors for the last/.test(w))
      assert.deepEqual(head(out.root), [], `${id}: the demo's names are still in a chart of ${sr} series named by its header`)
      const spokenAll = allWords(out.root).join(' | ')
      for (const nm of names) assert.ok(spokenAll.includes(nm), `${id}: the name ${nm} is nowhere in the chart (${sr} series)`)
      // by setting, over data with no header
      const bare = attempt(id, text.split('\n').slice(1).join('\n'))
      assert.ok('root' in bare)
      const renamed = applySetting(registry, bare.root, 'names', names.map((x) => `${x}!`).join(', '))
      assert.ok(renamed.ok, JSON.stringify(renamed))
      assert.ok(allWords(renamed.root).join(' | ').includes(`${names[0]}!`), `${id}: the names setting does not reach the chart`)
      assert.deepEqual(head(renamed.root), [], `${id}: the demo's names are left after the names setting`)
      assert.equal((readSettings(registry, renamed.root) as Record<string, unknown>).names, names.map((x) => `${x}!`).join(', '))
    }
  })
}

// Review I8: the table is rebuilt with the data and the names; shown, it must still say so.
test('a shown data table still reads back as shown after new data or names, on every chart', () => {
  const words = (v: unknown) => (typeof v === 'string' ? v : (v as { br?: boolean; text: string }[]).map((r) => (r.br ? '\n' : r.text)).join(''))
  let charts = 0
  for (const b of ui.blocks!.filter((x) => x.id.startsWith('shadcn.chart-') && x.settings?.some((s) => s.key === 'table'))) {
    const made = insertBlock(registry, b.id, 'default', 'c1')
    assert.ok(made.ok)
    const shown = applySetting(registry, made.root, 'table', 'show')
    assert.ok(shown.ok, b.id)
    const now = readSettings(registry, shown.root)
    const changes: [string, string][] = [['data', words(now.data).replace(/,(\d+)/, (_, n) => `,${+n + 1}`)]]
    if (b.settings!.some((s) => s.key === 'names')) changes.push(['names', `Guests, ${words(now.names).split(', ').slice(1).join(', ')}`.replace(/, $/, '')])
    for (const [key, value] of changes) {
      const a = applySetting(registry, shown.root, key, value)
      assert.ok(a.ok, `${b.id} ${key}`)
      assert.equal(readSettings(registry, a.root).table, 'show', `${b.id} after ${key}`)
      const hid = applySetting(registry, a.root, 'table', '')
      assert.ok(hid.ok && readSettings(registry, hid.root).table === '', `${b.id} hides after ${key}`)
    }
    charts++
  }
  assert.ok(charts >= 60, String(charts))
})
