// Review C1, I5, I6: the reader of a chart's data. Random and hostile input, for every chart block, is either refused in words (a throw: core reports the message and the document stays) or accepted, compiles, reads back and settles; and the rules, one by one.
import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, readSettings } from '@culmjs/core'
import ui from '../src/index.ts'
import { readFile } from 'node:fs/promises'
import { readData, readNumber, READER_RULES, type Bounds } from '../src/blocks/chart-data.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!
const BLOCKS = (ui.blocks ?? []).filter((b) => b.id.startsWith('shadcn.chart-') && b.settings.some((s) => s.key === 'data')).map((b) => b.id)

// a small seeded generator: the same inputs every run
let seed = 20261219
const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32)
const pick = <T,>(a: T[]): T => a[Math.floor(rnd() * a.length)]
const TOKENS = ['', ' ', 'A', 'hello', 'NaN', 'Infinity', '-Infinity', '-1', '-1e999', '1e999', '0', '0.0001', '5', '12', '1200', '1,200', '"1,200"', '$5', '5%', '1e12', '9'.repeat(40), '\u0000', '<b>x</b>', '</style><script>', '{"__proto__":1}', 'ａ', '"', '""', '"a"b"']
const HOSTILE = ['', '\n', '\n\n\n', ',', ',,,', ';;;', '\t\t', 'A', 'A,', 'A,hello', 'A,0\nB,0\nC,0', 'A,1', 'header\nA,1\nB,2', 'A,-5\nB,-6', 'A,1e999\nB,2', 'A,1\nB', 'A,1,2,3,4,5,6,7,8,9\nB,1', '\r\nA,1\r\nB,2\r\n', 'A,1\n'.repeat(400), 'A,1,2\nB', '"unclosed,1\nB,2', 'A,1\n\u0000,2', 'x'.repeat(300_000)]
const random = (): string => Array.from({ length: Math.floor(rnd() * 60) }, () => Array.from({ length: 1 + Math.floor(rnd() * 5) }, () => pick(TOKENS)).join(rnd() < 0.7 ? ',' : pick([';', '\t']))).join(rnd() < 0.9 ? '\n' : '\r\n')
const INPUTS = [...HOSTILE, ...Array.from({ length: 40 }, random)]

const textOf = (back: unknown) => (Array.isArray(back) ? (back as { text?: string; br?: true }[]).map((r) => (r.br ? '\n' : r.text)).join('') : String(back))
function attempt(block: string, data: string) {
  const r = insertBlock(registry, block, 'default', 'c1')
  assert.ok(r.ok, JSON.stringify(r))
  try {
    const a = applySetting(registry, r.root, 'data', data)
    assert.ok(a.ok, `${block}: applySetting answered ${JSON.stringify(a).slice(0, 200)}`)
    return { root: a.root, refused: undefined }
  } catch (e) {
    return { root: undefined, refused: (e as Error).message }
  }
}

test('there are chart blocks with a data setting', () => assert.ok(BLOCKS.length >= 70, String(BLOCKS.length)))

for (const block of BLOCKS) {
  test(`${block}: ${INPUTS.length} hostile and random inputs are refused in words, or compile, read back and settle`, () => {
    for (const input of INPUTS) {
      const out = attempt(block, input)
      if (out.refused !== undefined) { assert.ok(out.refused.length > 12 && !/undefined|NaN|\[object/.test(out.refused.replace(/"[^"]*"/g, '')), `${block}: ${JSON.stringify(input.slice(0, 40))} refused without a reason: ${out.refused}`); continue }
      const site = emptySite('Ada', look)
      site.pages[0].root.children = [out.root!]
      const c = compilePage(site, 'home', { registry })
      assert.ok(c.ok, `${block}: ${JSON.stringify(input.slice(0, 80))} was accepted and does not compile: ${c.ok ? '' : JSON.stringify(c.problems).slice(0, 300)}`)
      const back = readSettings(registry, out.root!).data
      const text = textOf(back)
      assert.ok(text.length > 0)
      const again = attempt(block, text)
      assert.ok(again.root, `${block}: what was read back is refused: ${again.refused}`)
      assert.deepEqual(readSettings(registry, again.root).data, back, `${block}: ${JSON.stringify(input.slice(0, 200))} is not stable`)
    }
  })
}

const B: Bounds = { rows: [1, 400], series: [1, 5] }
const read = (t: string, b: Bounds = B, names: string[] = []) => readData(t, b, names)
const ok = (t: string, b: Bounds = B) => { const r = read(t, b); assert.ok(r.ok, `${JSON.stringify(t)}: ${r.ok ? '' : r.error}`); return r.data }
const why = (t: string, re: RegExp, b: Bounds = B) => { const r = read(t, b); assert.ok(!r.ok, `${JSON.stringify(t)} was accepted`); assert.match(r.error, re) }

test('the reader takes what people paste', () => {
  assert.deepEqual(ok('A,1\nB,2'), { labels: ['A', 'B'], values: [[1, 2]], names: ['Series 1'] })
  assert.deepEqual(ok('Month\tRevenue\tCost\nJan\t10\t4\nFeb\t12\t5').values, [[10, 12], [4, 5]], 'tabs from a spreadsheet')
  assert.deepEqual(ok('Month\tRevenue\tCost\nJan\t10\t4\nFeb\t12\t5').names, ['Revenue', 'Cost'], 'the header row names the series')
  assert.deepEqual(ok('Jan;10;4\nFeb;12;5').values, [[10, 12], [4, 5]], 'semicolons')
  assert.deepEqual(ok('Jan,$120\nFeb,"$1,200.00"').values, [[120, 1200]], 'a currency sign and a quoted thousand with its cents')
  assert.deepEqual(ok('Jan,12%\nFeb,7.5%').values, [[12, 7.5]], 'a percent is the number as written')
  assert.deepEqual(ok('Jan;12,5\nFeb;1.250,5\nMar;9').values, [[12.5, 1250.5, 9]], 'decimal commas between semicolons')
  assert.deepEqual(ok('Jan,1 200\nFeb,2 350').values, [[1200, 2350]], 'spaces as thousands')
  assert.deepEqual(ok('"Jan, 2024",5\nFeb,6').labels, ['Jan, 2024', 'Feb'], 'a quoted label with the separator')
  assert.deepEqual(ok('Jan,(5)\nFeb,3', { ...B, signed: true }).values, [[-5, 3]], 'brackets are a minus')
  assert.deepEqual(ok('10\n20\n30').values, [[10, 20, 30]], 'values pasted alone are numbered')
  assert.deepEqual(ok('A,1,2,\nB,3,4,').values, [[1, 3], [2, 4]], 'a spreadsheet pads rows with empty cells')
  assert.deepEqual(ok('A,1\n\nB,2\n').labels, ['A', 'B'], 'blank lines are dropped')
  assert.equal(ok('A,1\nB,2').names![0], 'Series 1')
  assert.deepEqual(read('A,1,2\nB,3,4', B, ['Desktop']).ok && (read('A,1,2\nB,3,4', B, ['Desktop']) as { data: { names: string[] } }).data.names, ['Desktop', 'Series 2'], "the chart's own names, then numbered")
  assert.equal(ok(`${'x'.repeat(60)},1`).labels[0].length, 40, 'a long label is cut with an ellipsis')
  assert.equal((ok(`${'x'.repeat(60)},1`).labels[0].slice(-1)), '…')
})

test('the reader refuses what it cannot read, with the line and the reason (nothing is replaced by other numbers)', () => {
  why('', /no data/i)
  why('A,1\nB,hello', /line 2.*"hello".*not a number/i)
  why('A,1,2\nB,3', /line 2 has 0 values|line 2 has 1 value/i)
  why('A,1\nB,', /line 2/i)
  why('A,1\nB,,3', /line 2/i)
  why('A,-4\nB,2', /line 1.*under 0/i)
  why('A,1e999\nB,2', /line 1/i)
  why('A,1e15\nB,2', /line 1.*over/i)
  why('A;1,200\nB;5', /line 1.*1\.2|decimal/i)
  why('A,1,2,3\nB,1,2,3', /3 series.*1 to 2 series|exactly/i, { rows: [1, 9], series: [1, 2] })
  why('A,1\nB,2', /2 rows.*exactly 3 rows|3 to/i, { rows: [3, 9], series: [1, 1] })
  why('A,1\nB,2\nC,3', /3 rows.*1 to 2/i, { rows: [1, 2], series: [1, 1] })
  why('A,0\nB,0', /nothing to share/i, { ...B, positive: true })
  why('hello\nthere', /line 1.*no number/i)
  why('x'.repeat(250_000), /characters/i)
})

test('numbers: what a cell may be, one reading only', () => {
  const v = (s: string, ctx: Parameters<typeof readNumber>[1] = {}) => { const r = readNumber(s, ctx); return 'v' in r ? r.v : r.why }
  assert.equal(v('1200'), 1200)
  assert.equal(v('1,200', { comma: 'thousand' }), 1200)
  assert.equal(v('1,200', { comma: 'decimal' }), 1.2)
  assert.match(String(v('1,200')), /two readings, 1.2 or 1,200/)
  assert.match(String(v('1.200')), /two readings, 1.2 or 1,200/)
  assert.equal(v('1.200', { dot: 'thousand' }), 1200)
  assert.equal(v('1.200', { dot: 'decimal' }), 1.2)
  assert.equal(v('12,5'), 12.5)
  assert.equal(v('1.200,5'), 1200.5)
  assert.equal(v('1,200.5'), 1200.5)
  assert.equal(v('1.200.300'), 1200300)
  assert.equal(v('1’200'), 1200)
  assert.equal(v('1,20,000'), 120000)
  assert.equal(v('$ 12'), 12)
  assert.equal(v('€12,50'), 12.5)
  assert.equal(v('−4'), -4)
  assert.equal(v('1e3'), 1000)
  assert.equal(v('2.5e-3'), 0.0025)
  assert.match(String(v('abc')), /not a number/)
  assert.match(String(v('1,2,3')), /commas/)
})

// review C2: every ordinary sheet that was misread, the bad cell on the first line too; what a refusal advises is then taken
const SHEETS: [sheet: string, refused: RegExp, advised: string][] = [
  ['Jan;1.200\nFeb;950\nMar;2.350', /line 1.*two readings/i, 'Jan;1200\nFeb;950\nMar;2350'],
  ['Jan\t1.200\nFeb\t950', /line 1.*two readings/i, 'Jan\t1200\nFeb\t950'],
  ['Region,2023,2024\nNorth,100,120', /line 1.*years/i, 'North,100,120'],
  ['Jan,1950,2010\nFeb,1,2', /line 1.*years/i, 'Jan,1950.0,2010\nFeb,1,2'],
  ['Month,1,2\nJan,3,4', /line 1/i, 'Jan,3,4'],
  ['Jan,1.2k\nFeb,950', /line 1.*not a number/i, 'Jan,1200\nFeb,950'],
  ['Jan,CHF 1200\nFeb,950', /line 1.*not a number/i, 'Jan,1200\nFeb,950'],
  ['Jan,n/a\nFeb,950', /line 1.*not a number/i, 'Jan,0\nFeb,950'],
  ['Jan,=SUM(B1:B2)\nFeb,950', /line 1.*not a number/i, 'Jan,3\nFeb,950'],
  ['Jan,0x10\nFeb,950', /line 1.*not a number/i, 'Jan,16\nFeb,950'],
  ['Jan,pending\nFeb,950', /line 1.*not a number/i, 'Jan,0\nFeb,950'],
  ['Jan,soon\nFeb,950', /line 1.*label like the rows/i, 'Jan,0\nFeb,950'],
  ['Q1,open sales\nQ2,950', /line 1.*label like the rows/i, 'Q1,0\nQ2,950'],
  ['Jan,1,200\nFeb,1,350', /split at its comma/i, 'Jan,1200\nFeb,1350'],
  ['Jan,$1,200\nFeb,$1,350', /split at its comma/i, 'Jan,"$1,200.00"\nFeb,"$1,350.00"'],
  ['Jan,950,000\nFeb,850,500', /split at its comma/i, 'Jan,950000\nFeb,850500'],
  ['Jan 5, 2024,10', /line 1.*date/i, '"Jan 5, 2024",10'],
  ['[{"month":"Jan","v":10}]', /JSON/, 'Jan,10'],
]
test('a sheet with two readings is refused with its line, and following the advice is taken', () => {
  for (const [sheet, refused, advised] of SHEETS) { why(sheet, refused); ok(advised) }
})

test('one row of a one-series chart with a split thousand is refused; with two series named it is two cells; a quoted cell with a line break says so', () => {
  for (const sheet of ['Jan,950,000', 'Jan,1,200', 'Jan,950,100']) {
    const one = read(sheet, B, ['Desktop'])
    assert.ok(!one.ok && /split at its comma/.test(one.error), `${sheet}: ${one.ok ? 'accepted' : one.error}`)
    assert.ok(read(sheet, B, ['Desktop', 'Mobile']).ok, sheet)
  }
  for (const sheet of ['Jan,950000', 'Jan,5,12', 'Month,Cost,Fee\nJan,1,200']) assert.ok(read(sheet, B, ['Desktop']).ok, sheet)
  why('Jan,"1\n200"\nFeb,5', /line 1 opens a quote.*line break/i)
  why('Jan,5\n"Feb\nMar",6', /line 2 opens a quote.*line break/i)
})

test('what is stored is read again without a doubt, by the data setting too', () => {
  for (const [text, values] of [['A;1,2345\nB;2', [[1.2345, 2]]], ['A\t1.2340\nB\t2', [[1.234, 2]]], ['Jan,1950.0,2010\nFeb,1,2', [[1950, 1], [2010, 2]]], ['Jan,5,120.0\nFeb,7,130', [[5, 7], [120, 130]]]] as const) {
    const r = read(text)
    assert.ok(r.ok, `${text}: ${r.ok ? '' : r.error}`)
    assert.deepEqual(r.data.values, values)
    const again = read(r.text)
    assert.ok(again.ok, `${r.text}: ${again.ok ? '' : again.error}`)
    assert.equal(again.text, r.text)
    assert.deepEqual(again.data.values, values)
  }
})

test('names that are numbers never become a row (review C1)', () => {
  const made = insertBlock(registry, 'shadcn.chart-bar-multiple', 'default', 'c1')
  assert.ok(made.ok)
  const step = (n: typeof made.root, k: string, v: string) => { const a = applySetting(registry, n, k, v); assert.ok(a.ok, JSON.stringify(a)); return a.root }
  let n = step(step(made.root, 'data', 'A,1,2\nB,3,4'), 'names', '2023, 2024')
  for (const [k, v] of [['names', '2023, 2024'], ['names', 'Last, This'], ['names', '2023, 2024'], ['title', 't']]) n = step(n, k, v)
  assert.equal(textOf(readSettings(registry, n).data), 'A,1,2\nB,3,4')
  assert.equal(readSettings(registry, n).names, '2023, 2024')
  // a name may hold a comma, in quotes
  n = step(n, 'names', '"Sales, net", Cost')
  assert.equal(readSettings(registry, n).names, '"Sales, net", Cost')
})

test('the README prints the rules of the reader', async () => {
  const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8')
  for (const r of READER_RULES) assert.ok(readme.includes(`| ${r.join(' | ')} |`), r[0])
})
