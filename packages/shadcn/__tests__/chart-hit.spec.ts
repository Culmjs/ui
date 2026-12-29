// The chart's hit boxes (hoverLayer): one over each hover column, none on a chart without columns, and nothing a visitor or `culm check` takes for a control.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createRegistry, insertBlock, type Node } from '@culmjs/core'
import { HOVER_MAX, hoverLayer } from '../src/blocks/chart-tooltip.ts'
import ui from '../src/index.ts'

const registry = createRegistry()
registry.use(ui)
const named = (n: Node, name: string): Node[] => [...(n.name === name ? [n] : []), ...(n.children ?? []).flatMap((c) => named(c, name))]

test('every chart has one bare hit box in each hover column and none elsewhere', () => {
  let columns = 0
  for (const block of ui.blocks!.filter((b) => /^shadcn\.chart(-|$)/.test(b.id)))
    for (const look of block.looks) {
      const hits = named(look.tree, 'Hit area')
      assert.equal(hits.length, named(look.tree, 'Hover').length, `${block.id} ${look.id}`)
      for (const h of hits) assert.ok(!h.on && !h.props && !h.state && !h.children, `${block.id} ${look.id} ${h.id} is a bare box`)
      columns += hits.length
    }
  assert.ok(columns > 100, `${columns} columns`)
})

test('a chart with no hover columns, or more points than HOVER_MAX, gets no hit box', () => {
  const tips = Array.from({ length: HOVER_MAX + 1 }, () => ({ label: 'a', rows: [], width: 0 }))
  const got = hoverLayer({ id: 'h', n: tips.length, mode: 'bands', tips: tips as never, place: {} as never })
  assert.deepEqual(got.columns, [])
  for (const id of ['shadcn.chart-bar-horizontal', 'shadcn.chart-pie-simple']) {
    const r = insertBlock(registry, id, 'default', 'c1')
    assert.ok(r.ok)
    assert.equal(named(r.root, 'Hit area').length, 0, id)
  }
})
