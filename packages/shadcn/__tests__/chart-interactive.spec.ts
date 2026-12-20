import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import ui from '../src/index.ts'
import { dayLabel, keptLabels, INTERACTIVE_DATA } from '../src/blocks/chart-interactive.ts'

const LIVE = JSON.parse(readFileSync(new URL('../../base/gate/reference/charts/interactive-widths.json', import.meta.url), 'utf8')).widths as Record<string, { chart: number[]; ticks: [string, number][] }>
const LINE = JSON.parse(readFileSync(new URL('../../base/gate/reference/charts/interactive-line-widths.json', import.meta.url), 'utf8')).widths as typeof LIVE
const LABELS = INTERACTIVE_DATA.split('\n').map((l) => dayLabel(l.split(',')[0]))

test('a date is the date typed (2024-04-01 is Apr 1); the demo\'s rows are typed a day before shadcn\'s source, whose captures were read in New York', () => {
  assert.equal(dayLabel('2024-04-01'), 'Apr 1')
  assert.deepEqual([LABELS[0], LABELS[1], LABELS.at(-1)], ['Mar 31', 'Apr 1', 'Jun 29'])
  assert.equal(dayLabel('Quarter one'), 'Quarter one')
  assert.equal(dayLabel('2024-13-45'), '2024-13-45')
})

test('keptLabels: the x labels recharts keeps (preserveEnd, minTickGap 32) at the 13 widths read live: the same labels, on the same centres', () => {
  for (const [w, live] of Object.entries(LIVE)) {
    const { keep } = keptLabels(LABELS, live.chart[0])
    assert.deepEqual(keep.map((i) => LABELS[i]), live.ticks.map((t) => t[0]), `${w} px`)
  }
})

test('keptLabels never answers an empty set or a label outside the data, whatever the labels', () => {
  for (const labels of [['a'], ['a', 'b'], ['x'.repeat(40), 'y'.repeat(40)], Array.from({ length: 120 }, (_, i) => String(i))]) {
    for (const w of [120, 282, 1230, 2000]) {
      const { keep, shift } = keptLabels(labels, w)
      assert.ok(keep.every((i) => i >= 0 && i < labels.length) && Number.isFinite(shift))
    }
  }
})

test('keptLabels for a line (labels on the points, the first on the plot\'s left edge): the same 13 widths read live on chart-line-interactive', () => {
  for (const [w, live] of Object.entries(LINE)) {
    const { keep } = keptLabels(LABELS, live.chart[0], 'line')
    assert.deepEqual(keep.map((i) => LABELS[i]), live.ticks.map((t) => t[0]), `${w} px`)
  }
})

// the review's C1: ninety rows of two stacked series write an upper area of 8,400 characters and a path mark is cut at 8,000: the shared area code writes such a fill with 2 decimals, so every area chart draws shadcn's own 91 days
const registry = createRegistry()
registry.use(ui)
for (const block of ['area-default', 'area-stacked', 'area-stacked-expand', 'area-gradient', 'area-legend', 'area-axes', 'area-linear', 'area-step']) {
  test(`shadcn.chart-${block} draws the 91 days of the demo (2 series): the setting applies and the page compiles`, () => {
    const site = emptySite('Ada', ui.looks!.find((l) => l.id === 'shadcn-neutral')!)
    const r = insertBlock(registry, `shadcn.chart-${block}`, 'default', 'c1')
    assert.ok(r.ok, JSON.stringify(r))
    const a = applySetting(registry, r.root, 'data', INTERACTIVE_DATA)
    assert.ok(a.ok, JSON.stringify(a))
    site.pages[0].root.children = [a.root]
    const c = compilePage(site, 'home', { registry })
    assert.ok(c.ok, c.ok ? '' : JSON.stringify(c.problems).slice(0, 300))
  })
}
