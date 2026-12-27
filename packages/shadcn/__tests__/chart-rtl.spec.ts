import test from 'node:test'
import assert from 'node:assert/strict'
import { createRegistry, insertBlock, type Node } from '@culmjs/core'
import ui from '../src/index.ts'

const registry = createRegistry()
registry.use(ui)
const trees = (ids: string[]) => ids.map((id, i): Node => { const r = insertBlock(registry, `shadcn.${id}`, 'default', `c${i}`); assert.ok(r.ok); return r.root })
const hits = (dir: 'ltr' | 'rtl', ids: string[]) => registry.measures().flatMap((m) => m.measure.checks({ dir, trees: trees(ids) } as never)).map((h) => `${h.rule} ${h.nodes[0]}`)

// gap chart-rtl (chart-layout.spec.ts reads the wrong order in a browser)
test('culm check reports a chart whose labels or hover columns a right-to-left page mirrors, and no other', () => {
  const ids = ['chart-area-default', 'chart-bar-negative', 'chart-bar-interactive', 'chart-pie-simple', 'chart-radar-default', 'chart-radial-simple']
  assert.deepEqual(hits('rtl', ids), ['chart-rtl c0', 'chart-rtl c1', 'chart-rtl c2'])
  assert.deepEqual(hits('ltr', ids), [])
  assert.ok(registry.checkIds().includes('shadcn.chart-rtl'))
})
