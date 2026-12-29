// Gap chart-edited-allows: what `culm check` prints on a chart that holds an author's own data, or another first month. The allows cover a block only as inserted, so these are errors and the command exits 1; the site still builds.
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { blocksSite, CULM, removeSite } from '../__tests__/fixture.ts'

const run = (site: string, verb: 'check' | 'build') => spawnSync('node', [CULM, verb], { cwd: site, encoding: 'utf8', timeout: 300_000 })
/** `overflow Text "Label Mon" reaches 12 px past Column "Label place" on phone.` to `overflow Text "Label" past Column "Label place"`; an overlap to its two nodes. */
const kindOf = (line: string) => line.replace(/^pages\/\S+ /, '').replace(/"(Label|Value|Tick) [^"]*"/g, '"$1"').replace(/ reaches [\d.]+ px past/, ' past').replace(/ overlap by .*| has text at .*| is painted .*| is [\d.]+ x .*| is [\d.]+ px wide .*| on \w+\.$/, '')

async function printed(block: Record<string, unknown>): Promise<{ status: number | null; kinds: string[]; allowed: number; built: number | null }> {
  const site = await blocksSite([{ id: 'c1', ...block }])
  try {
    const c = run(site, 'check')
    const lines = c.stderr.split('\n').filter((l) => l.startsWith('pages/'))
    return { status: c.status, kinds: [...new Set(lines.map(kindOf))].sort(), allowed: lines.filter((l) => l.includes('(allowed by')).length, built: run(site, 'build').status }
  } finally {
    await removeSite(site)
  }
}

test('gap chart-edited-allows: a chart with an author\'s data fails `culm check` with errors no allow covers, and builds', { timeout: 300_000 }, async () => {
  const r = await printed({ block: 'shadcn.chart-line-dots', data: 'Mon,10\nTue,20\nWed,15' })
  assert.equal(r.status, 1)
  assert.equal(r.built, 0)
  assert.equal(r.allowed, 0)
  // the whole list: a kind that leaves it is a fix (take it out here and in README), a kind that joins it is a new finding
  assert.deepEqual(r.kinds, ['contrast Text "Label"', 'overflow Box "Dot" past Box "Dot place"', 'overflow Row "Hover columns" past Box "Overlay"', 'overflow Text "Label" past Column "Label"', 'overlap Box "Dot place" and Box "Hit area"', 'overlap Box "Grid" and Box "Overlay"', 'overlap Box "Grid" and Box "Series"', 'overlap Box "Series" and Box "Overlay"'])
})

test('gap chart-edited-allows: a first month other than the first row fails `culm check` too', { timeout: 300_000 }, async () => {
  const r = await printed({ block: 'shadcn.chart-pie-interactive', active: 'row3' })
  assert.equal(r.status, 1)
  assert.equal(r.built, 0)
  assert.deepEqual(r.kinds, ['overlap Row "Value" and Button "Choose the month"', 'overlap Shape "Chart" and Shape "Chart"', 'overlap Shape "Icon chevron-down" and Button "Choose the month"', 'tap-target Button "Choose the month"'])
})
