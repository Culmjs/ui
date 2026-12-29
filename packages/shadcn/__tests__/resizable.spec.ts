import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, createRegistry, insertBlock, isAsInserted, readSettings } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { chartRtlMeasure } from '../src/blocks/chart-rtl.ts'

const registry = createRegistry()
registry.use(makePlugin())
const insert = (look: string) => {
  const r = insertBlock(registry, 'shadcn.resizable', look, 'x')
  assert.ok(r.ok)
  return r.root
}
const set = (root: Node, key: string, value: string) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, JSON.stringify(r))
  return r.root
}
const all = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(all)]
const hits = (dir: 'ltr' | 'rtl', root: Node) => chartRtlMeasure.checks!({ dir, trees: [root] } as never).map((h) => h.rule)

test('resizable: limits and name reach the handles of every look', () => {
  for (const look of ['default', 'handle', 'vertical', 'rtl']) {
    const root = set(set(set(insert(look), 'min', '20'), 'max', '70'), 'name', 'Ziehen')
    const handles = all(root).filter((n) => n.kind === 'island').map((n) => n.props!.settings as Record<string, string>)
    assert.deepEqual(handles[0], { name: 'Ziehen', min: '20', max: '70' }, look)
    assert.ok(handles.every((h) => h.name === 'Ziehen'), look)
  }
})

test('resizable: the rtl look is for a left-to-right site until it is set to read as the site does, and culm check says so', () => {
  const drawn = insert('rtl')
  assert.deepEqual(drawn.children!.map((n) => n.style!.base!.order), [0, -1, -2])
  assert.deepEqual(hits('rtl', drawn), ['resizable-rtl'])
  assert.deepEqual(hits('ltr', drawn), [])
  const site = set(drawn, 'rtl', 'site')
  assert.ok(site.children!.every((n) => !n.style?.base?.order))
  assert.deepEqual(hits('rtl', site), [])
  // the other looks read as the site does from the start; a column's panels are never reordered
  assert.deepEqual(hits('rtl', insert('default')), [])
  assert.ok(set(insert('vertical'), 'rtl', 'mirror').children!.every((n) => !n.style?.base?.order))
  // and a column, where it would do nothing, is not offered it
  assert.ok(!('rtl' in readSettings(registry, insert('vertical'))))
  assert.equal(readSettings(registry, insert('default')).rtl, 'site')
})

test('resizable: the labels and the guide say whose min and max they are', () => {
  const def = registry.block('shadcn.resizable')!
  const label = (key: string) => def.settings!.find((s) => s.key === key)!.label
  assert.match(label('min'), /either panel beside the main handle/)
  assert.match(label('max'), /first panel beside the main handle/)
  assert.match(def.guide!, /min \(either panel beside the main handle\), max \(the first\)/)
  assert.match(def.guide!, /A handle you add has no limits unless its island's settings say min and max/)
})

test('gap resizable-edited-allows: a panel with a block of the owner is not as inserted, so the grip loses its allow', () => {
  const root = insert('handle')
  assert.ok(isAsInserted(registry, root))
  root.children![0]!.children = [{ id: 'mine', kind: 'text', text: 'mine' } as Node]
  assert.ok(!isAsInserted(registry, root), 'core keeps allows with owner content: close resizable-edited-allows')
})
