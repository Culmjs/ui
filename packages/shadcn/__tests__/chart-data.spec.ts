// Round 3, C1: no text in `data` may break a page. One parser (chart-data.ts), and this property test: random and hostile input, for every chart block, always applies, compiles, reads back, and applying what was read back changes nothing.
import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, readSettings } from '@culmjs/core'
import ui from '../src/index.ts'
import { parseData, LIMITS, type ChartType } from '../src/blocks/chart-data.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!
const BLOCKS = (ui.blocks ?? []).filter((b) => b.id.startsWith('shadcn.chart-') && b.settings.some((s) => s.key === 'data')).map((b) => b.id)

// a small seeded generator: the same inputs every run
let seed = 20261219
const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32)
const pick = <T,>(a: T[]): T => a[Math.floor(rnd() * a.length)]
const TOKENS = ['', ' ', 'A', 'hello', 'NaN', 'Infinity', '-Infinity', '-1', '-1e999', '1e999', '0', '0.0001', '5', '12', '1200', '1,200', '"1,200"', '1e12', '9'.repeat(40), '\u0000', '<b>x</b>', '</style><script>', '{"__proto__":1}', 'ａ', '😀', 'مرحبا', 'x'.repeat(500), '\t', '1_000', '0x10', '.', '-', '+5']
const HOSTILE = ['', '\n', '\n\n\n', ',', ',,,', 'A', 'A,', 'A,hello', 'A,0\nB,0\nC,0', 'A,1', 'header\nA,1\nB,2', 'A,-5\nB,-6', 'A,1e999\nB,2', 'A,1\nB', 'A,1,2,3,4,5,6,7,8,9\nB,1', '\r\nA,1\r\nB,2\r\n', 'A,1\n'.repeat(400), 'A,1,2\nB'.repeat(30), 'Quarter one,5\nQuarter two,6\nQuarter three,7', 'A,100\nB,0.0000001', 'A,1200000000\nB,5', 'A,100\nB,0\nC,0', 'x'.repeat(100000)]
const random = (): string => Array.from({ length: Math.floor(rnd() * 60) }, () => Array.from({ length: 1 + Math.floor(rnd() * 5) }, () => pick(TOKENS)).join(rnd() < 0.9 ? ',' : pick([';', ' ', '\t']))).join(rnd() < 0.9 ? '\n' : '\r\n')
const INPUTS = [...HOSTILE, ...Array.from({ length: 40 }, random)]

const compile = (block: string, data: string) => {
  const site = emptySite('Ada', look)
  const r = insertBlock(registry, block, 'default', 'c1')
  assert.ok(r.ok, JSON.stringify(r))
  const a = applySetting(registry, r.root, 'data', data)
  assert.ok(a.ok, `${block}: applySetting refused ${JSON.stringify(data.slice(0, 60))}: ${JSON.stringify(a)}`)
  site.pages[0].root.children = [a.root]
  const c = compilePage(site, 'home', { registry })
  assert.ok(c.ok, `${block}: ${JSON.stringify(data.slice(0, 80))} does not compile: ${c.ok ? '' : JSON.stringify(c.problems).slice(0, 300)}`)
  return a.root
}

test('there are chart blocks with a data setting', () => assert.ok(BLOCKS.length >= 7, String(BLOCKS.length)))

for (const block of BLOCKS) {
  test(`${block}: ${INPUTS.length} hostile and random inputs always compile, read back what was understood, and settle`, () => {
    for (const input of INPUTS) {
      const root = compile(block, input)
      const back = readSettings(registry, root).data
      const text = Array.isArray(back) ? (back as { text?: string; br?: true }[]).map((r) => (r.br ? '\n' : r.text)).join('') : String(back)
      assert.ok(text.length > 0, `${block}: reads back nothing for ${JSON.stringify(input.slice(0, 40))}`)
      // what was understood, applied again, is the same data (the parse is a fixed point)
      const again = compile(block, text)
      const back2 = readSettings(registry, again).data
      assert.deepEqual(back2, back, `${block}: ${JSON.stringify(input.slice(0, 200))} is not stable: ${JSON.stringify(back).slice(0, 200)} then ${JSON.stringify(back2).slice(0, 200)}`)
    }
  })
}

test('the parser: the rules, one by one', () => {
  const fb = { labels: ['x', 'y', 'z'], values: [[1, 2, 3]] }
  const p = (t: string, ty: ChartType = 'bar') => parseData(t, ty, fb).data
  assert.deepEqual(p('A,1\nB,2'), { labels: ['A', 'B'], values: [[1, 2]] })
  assert.deepEqual(p('A,hello\nB,2'), { labels: ['B'], values: [[2]] }, 'a line with no number is skipped')
  assert.deepEqual(p('A,1,hello\nB,2,3').values, [[1, 2], [0, 3]], 'a value that is not a number is 0')
  assert.deepEqual(p('A,-4\nB,2').values, [[0, 2]], 'a negative value is 0')
  assert.deepEqual(p('A,1,2\nB,5').values, [[1, 5], [2, 0]], 'a short row is padded with 0')
  assert.deepEqual(p('nothing at all'), fb, "nothing usable keeps the chart's own data")
  assert.deepEqual(p('A,1', 'area').labels, ['A', '2'], 'an area needs 2 points: padded, numbered')
  assert.equal(p('A,1\n'.repeat(500), 'pie').labels.length, LIMITS.pie.max)
  assert.equal(p('A,1,2,3,4,5,6,7\n', 'bar').values.length, LIMITS.bar.series)
  assert.equal(p('A,1,2,3\n', 'radial').values.length, 2) // two series at most: radial-stacked's one category of two values (the other radials draw the first)
  assert.deepEqual(p('Quarter one,5\nQuarter two,6').labels, ['Quarter one', 'Quarter two'], 'a label is not cut to 3 letters')
  assert.deepEqual(p('1,200'), { labels: ['1'], values: [[200]] }, '1,200 is a label and a value, not a thousand and two hundred')
  assert.equal(parseData('A,1e999,5', 'bar', fb).data.values[0][0], 0, 'infinite is 0')
  assert.equal(parseData('A,9e99', 'bar', fb).data.values[0][0], 1e12, 'a huge value is clamped')
})
