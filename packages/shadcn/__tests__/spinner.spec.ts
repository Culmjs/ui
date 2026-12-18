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

test('both looks turn with core\'s CSS loop: animate spin on the shape itself, and no motion', () => {
  for (const look of ['default', 'muted']) {
    const n = inserted(look)
    assert.equal(n.style!.base!.animate, 'spin', look)
    assert.equal(n.motion, undefined, look)
  }
})

test('both looks validate and compile to a labelled svg that spins in css: a keyframe rule and no motion script', () => {
  for (const look of ['default', 'muted']) {
    const site = emptySite('Ada', LOOK)
    site.pages[0].root.children = [inserted(look)]
    assert.deepEqual(validateSite(site, registry), [], look)
    const page = compilePage(site, 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    assert.match(page.html, /<svg[^>]*aria-label="Loading"/)
    assert.match(page.css, /@keyframes s-lp-spin\{to\{rotate:360deg\}\}/, look)
    assert.match(page.css, /animation:s-lp-spin 1s linear infinite/, look)
    assert.equal(page.stats.scriptBytes.timeline, undefined, look)
  }
})

const profile = { kinds: ['column', 'shape'], blocks: ['shadcn.spinner'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = { op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.spinner', look: 'default', id: 'sp1' } as never

// core Task 1.10: animate is a style decl, not a motion, so a surface takes it (validate/surface.ts refuses a node with a motion only)
test('a surface takes every look of the spinner: animate is no motion (shape and shadcn.spinner in the profile are enough)', () => {
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  for (const [i, look] of ['default', 'muted', 'still', 'still-muted'].entries()) {
    const r = made.surface.apply([{ ...(op as object), look, id: `x${i}` } as never])
    assert.ok(r.ok, `${look}: ${JSON.stringify(!r.ok && r.problems)}`)
  }
  const narrow = createSurface({ registry, profile: { ...profile, kinds: ['column'] }, look: LOOK })
  assert.ok(narrow.ok)
  const n = narrow.surface.apply([op])
  assert.ok(!n.ok && n.problems.some((p) => p.rule === 'surface.kind'))
  const none = createSurface({ registry, profile: { ...profile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(none.ok)
  const m = none.surface.apply([op])
  assert.ok(!m.ok && m.problems.some((p) => p.rule === 'surface.block'), JSON.stringify(m))
})

test('the shadcn.spinner guide names the looks and that it spins in css, within 500 characters, with no script and no site-only tier', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.spinner')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(!/surface\.motion|motion runtime|site only/i.test(g), 'no old tier')
  assert.ok(/css/i.test(g) && /no script/i.test(g) && /safe in a surface/i.test(g), 'css, no script, surface')
  for (const l of ['default', 'muted', 'still', 'still-muted']) assert.ok(g.includes(l), l)
  assert.ok(/spins/.test(g) && !/does not spin/.test(g), 'spin')
})

test('the still looks draw the same ring with no animate: they differ from the spinning looks by that one decl', () => {
  for (const [still, moving] of [['still', 'default'], ['still-muted', 'muted']]) {
    const a = inserted(still), b = inserted(moving)
    assert.equal(a.style!.base!.animate, undefined, still)
    assert.equal(a.motion, undefined, still)
    const { animate: _a, ...base } = b.style!.base!
    assert.deepEqual({ ...a, origin: undefined }, { ...b, style: { ...b.style, base }, origin: undefined }, still)
    const site = emptySite('Ada', LOOK)
    site.pages[0].root.children = [a]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok && !/s-lp-spin/.test(compiled.css), still)
  }
})
