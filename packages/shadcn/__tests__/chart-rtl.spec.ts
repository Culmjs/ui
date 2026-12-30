import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, createRegistry, insertBlock, type Node } from '@culmjs/core'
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

test('culm check reports a context menu drawn from the right on a right-to-left page, and not one that reads as the site does', () => {
  const menu = (look: string, rtl?: string): Node => {
    const r = insertBlock(registry, 'shadcn.context-menu', look, 'm'); assert.ok(r.ok)
    if (!rtl) return r.root
    const a = applySetting(registry, r.root, 'rtl', rtl); assert.ok(a.ok, a.ok ? '' : JSON.stringify(a.problems))
    return a.root
  }
  const found = (dir: 'ltr' | 'rtl', tree: Node) => registry.measures().flatMap((m) => m.measure.checks({ dir, trees: [tree] } as never)).map((h) => h.rule)
  assert.deepEqual(found('rtl', menu('rtl')), ['context-menu-rtl'])
  assert.deepEqual(found('rtl', menu('rtl', 'site')), [])
  assert.deepEqual(found('rtl', menu('default')), [])
  assert.deepEqual(found('ltr', menu('rtl')), [])
  // the setting writes back what it took, and finds nothing to write in another look
  assert.deepEqual(applySetting(registry, menu('rtl', 'site'), 'rtl', 'mirror'), { ok: true, root: menu('rtl') })
  assert.deepEqual(menu('default', 'site'), menu('default'))
})
