import test from 'node:test'
import assert from 'node:assert/strict'
import { compilePage, createRegistry, emptySite, insertBlock, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { c } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (look = 'default', id = 'sp1'): Node => {
  const r = insertBlock(registry, 'shadcn.spinner', look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const px = (n: number) => ({ n, unit: 'px' })

test('a spinner is a named 16 px shape: lucide loader-circle, no fill, a 2 unit stroke, labelled Loading', () => {
  const root = inserted()
  assert.deepEqual([root.kind, root.name, root.slot], ['shape', 'Spinner', {}])
  assert.deepEqual(root.props?.geometry, { type: 'path', d: 'M21 12a9 9 0 1 1-6.219-8.56', view: [24, 24] })
  assert.deepEqual([root.props?.fill, root.props?.label], ['none', 'Loading'])
  assert.equal((root.props?.stroke as { width: number }).width, 2)
  assert.deepEqual([root.style!.base!.width, root.style!.base!.height], [px(16), px(16)])
})

test('default strokes in the ink colour and muted in muted-foreground', () => {
  assert.equal((inserted('default').props?.stroke as { color: unknown }).color, 'ink')
  assert.deepEqual((inserted('muted').props?.stroke as { color: unknown }).color, c('muted-foreground'))
})

test('both looks validate and compile to a labelled svg, with no animation (core has none)', () => {
  for (const look of ['default', 'muted']) {
    const site = emptySite('Ada', LOOK)
    site.pages[0].root.children = [inserted(look)]
    assert.deepEqual(validateSite(site, registry), [], look)
    const page = compilePage(site, 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    assert.match(page.html, /<svg[^>]*aria-label="Loading"/)
    assert.ok(!/animation|@keyframes/.test(page.css), look)
  }
})

const profile = { kinds: ['column', 'shape'], blocks: ['shadcn.spinner'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = { op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.spinner', look: 'default', id: 'sp1' } as never

test('a surface listing column, shape and shadcn.spinner inserts it; without shape it is refused with surface.kind, without the block with surface.block', () => {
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

test('the shadcn.spinner guide names the tier, the kind, the looks and that it does not spin, within 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.spinner')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/safe in a surface/i.test(g), 'tier')
  assert.ok(/shape kind/.test(g), 'kind')
  for (const l of ['default', 'muted']) assert.ok(g.includes(l), l)
  assert.ok(/does not spin/.test(g), 'spin')
})
