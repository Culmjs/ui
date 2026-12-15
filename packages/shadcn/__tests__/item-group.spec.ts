import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)
const inserted = (look: string): Node => {
  const r = insertBlock(registry, 'shadcn.item-group', look, 'ig')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const nodes = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(nodes)]

test('the group is a column of three items; separated puts a 1 px border-coloured rule between each two', () => {
  const g = inserted('default')
  assert.deepEqual([g.kind, g.children!.map((n) => n.id)], ['column', ['ig.i1', 'ig.i2', 'ig.i3']])
  const s = inserted('separated')
  assert.deepEqual(s.children!.map((n) => n.id), ['ig.i1', 'ig.sep1', 'ig.i2', 'ig.sep2', 'ig.i3'])
  assert.deepEqual(s.children![1].style!.base, { bg: { style: 'shadcn-border' }, width: 'fill', height: { n: 1, unit: 'px' } })
  assert.equal(nodes(s).filter((n) => n.kind === 'button').length, 3)
  assert.ok(!nodes(s).some((n) => /header|footer|cover/.test(n.id)))
})

test('variant and size reach all three items', () => {
  const r = applySetting(registry, inserted('default'), 'variant', 'outline')
  assert.ok(r.ok)
  for (const i of r.root.children!) assert.deepEqual((i.style!.base as { border: { color: unknown } }).border.color, { style: 'shadcn-border' })
  const z = applySetting(registry, inserted('default'), 'size', 'sm')
  assert.ok(z.ok)
  const pads = z.root.children!.map((i) => (i.style!.base as { padding: unknown }).padding)
  assert.equal(new Set(pads.map((p) => JSON.stringify(p))).size, 1)
  assert.notEqual(JSON.stringify(pads[0]), JSON.stringify((inserted('default').children![0].style!.base as { padding: unknown }).padding))
})

test('both looks validate and compile; a surface inserts them', () => {
  for (const look of ['default', 'separated']) {
    const site = emptySite('Ada', LOOK)
    site.pages[0].root.children = [inserted(look)]
    assert.deepEqual(validateSite(site, registry), [])
    assert.ok(compilePage(site, 'home', { registry }).ok)
  }
  const profile = { kinds: ['row', 'column', 'icon', 'text', 'button', 'box'], blocks: ['shadcn.item-group'], layout: 'desktop' as const, elements: 60, depth: 8 }
  for (const [i, look] of ['default', 'separated'].entries()) {
    const made = createSurface({ registry, profile, look: LOOK })
    assert.ok(made.ok)
    const a = made.surface.apply([{ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.item-group', look, id: `g${i}` } as never])
    assert.ok(a.ok, JSON.stringify(!a.ok && a.problems))
  }
})

test('the guide is within 500 characters and names the looks and settings', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.item-group')!.guide!
  assert.ok(g.length <= 500 && /safe in a surface/i.test(g), g)
  for (const w of ['default', 'separated', 'variant', 'size']) assert.ok(g.includes(w), w)
})
