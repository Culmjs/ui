import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { c } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (id = 'sp1'): Node => {
  const r = insertBlock(registry, 'shadcn.separator', 'default', id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const px = (n: number) => ({ n, unit: 'px' })

test('the default is a named box in the border colour, 1 px tall and the full width', () => {
  const root = inserted()
  assert.deepEqual([root.kind, root.name, root.slot], ['box', 'Separator', {}])
  const b = root.style!.base!
  assert.deepEqual([b.bg, b.width, b.height], [c('border'), 'fill', px(1)])
})

test('orientation vertical is 1 px wide and the full height; back to horizontal restores it, with nothing left over', () => {
  const v = set(inserted(), 'orientation', 'vertical')
  assert.deepEqual([v.style!.base!.width, v.style!.base!.height, v.style!.base!.bg], [px(1), 'fill', c('border')])
  assert.equal(readSettings(registry, v).orientation, 'vertical')
  assert.deepEqual(set(v, 'orientation', 'horizontal'), set(inserted(), 'orientation', 'horizontal'))
  assert.deepEqual(set(v, 'orientation', 'horizontal').style!.base, inserted().style!.base)
})

test('an unknown orientation is refused', () => {
  const r = applySetting(registry, inserted(), 'orientation', 'diagonal')
  assert.ok(!r.ok)
})

test('both orientations validate and compile', () => {
  for (const o of ['horizontal', 'vertical']) {
    const site = emptySite('Ada', LOOK)
    site.pages[0].root.children = [set(inserted(), 'orientation', o)]
    assert.deepEqual(validateSite(site, registry), [], o)
    const page = compilePage(site, 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  }
})

const profile = { kinds: ['column', 'box'], blocks: ['shadcn.separator'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = { op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.separator', look: 'default', id: 'sp1' } as never

test('a surface listing column, box and shadcn.separator inserts it; without box it is refused with surface.kind, without the block with surface.block', () => {
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  const r = made.surface.apply([op])
  assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
  const narrow = createSurface({ registry, profile: { ...profile, kinds: ['column'] }, look: LOOK })
  assert.ok(narrow.ok)
  const n = narrow.surface.apply([op])
  assert.ok(!n.ok)
  assert.ok(n.problems.every((p) => p.rule === 'surface.kind'))
  const none = createSurface({ registry, profile: { ...profile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(none.ok)
  const m = none.surface.apply([op])
  assert.ok(!m.ok)
  assert.equal(m.problems[0].rule, 'surface.block')
})

test('the shadcn.separator guide names the tier, the kind, the setting and the missing <hr>, within 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.separator')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/safe in a surface/i.test(g), 'tier')
  assert.ok(/box kind/.test(g), 'kind')
  assert.ok(/orientation/.test(g) && /vertical/.test(g), 'setting')
  assert.ok(/not an <hr>/.test(g), 'element')
})
