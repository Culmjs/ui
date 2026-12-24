// Review 2026-12-23 I1: shadcn never stacks a tooltip row, so the kit does only when the drawn words do not fit the panel: 160 px of its own, or the demo's width (tooltip-advanced, 180).
import test from 'node:test'
import assert from 'node:assert/strict'
import { panel, type Tip } from '../src/blocks/chart-tooltip.ts'

const width = (t: Tip) => (panel('p', t).style!.base as { width: unknown }).width
const stacks = (t: Tip) => JSON.stringify(panel('p', t)).includes('"br":true')
const two = (name: string, value: string, more: Partial<Tip> = {}): Tip => ({ label: 'January', rows: [{ colour: '#000000', name, value }, { colour: '#000000', name: 'Desktop', value }], ...more })
const advanced = (name: string): Tip => two(name, '380', { width: 180, format: { kind: 'total', unit: 'kcal', total: '800' } })

test('a name that fits stays on one line, as shadcn draws it', () => {
  const fits: [string, string[]][] = [['186', ['New Customers', 'Email Marketing', 'Organic Search', 'Direct Traffic', 'Team Members']], ['1,234', ['Mobile Web', 'Web Mobile', 'Weekly Mail', 'Mobile Apps', 'Commercial', 'Warm Meals']], ['1,234,567', ['Desktop']]]
  for (const [value, names] of fits) for (const name of names) {
    const t = two(name, value)
    assert.ok(!stacks(t), `${name} ${value}`)
    assert.equal(width(t), 'fit', `${name} ${value}`)
  }
  assert.ok(!stacks(two('New Members', '1,234')), 'shadcn draws it 157 px wide: no gap between the name and the value')
  for (const name of ['Weekly Mail', 'Mobile Apps', 'Direct Traffic', 'Page Visitors']) assert.ok(!stacks(advanced(name)), name)
})

// gap chart-tooltip-long-names: shadcn's panel grows with a long name; the kit's holds 160 px (or the demo's width), so that it stays inside a phone's card
test('a name really wider than the panel stands over its value', () => {
  for (const t of [two('Returning Visitors', '1,234'), two('WWWWWWWWWWWW', '5'), two('Returning customers total', '1234567'), two('東京都の新規顧客の合計数です', '5'), advanced('Morning cross country running'), advanced('WWWWWWWWWWWW')]) {
    assert.ok(stacks(t), t.rows[0].name)
    assert.deepEqual(width(t), { n: t.width ?? 160, unit: 'px' })
  }
})
