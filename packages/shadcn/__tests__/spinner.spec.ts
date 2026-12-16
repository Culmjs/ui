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

const SPIN = { trigger: 'load', repeat: 'loop', steps: [{ target: 'self', from: { rotateDeg: 0 }, to: { rotateDeg: 360 }, durationMs: 1000, ease: 'linear' }] }

test('both looks turn once per second, linear, forever: a looping rotateDeg motion on the shape itself', () => {
  for (const look of ['default', 'muted']) assert.deepEqual(inserted(look).motion, SPIN, look)
})

test('both looks validate and compile to a labelled svg with core\'s motion runtime (a tier 2 script, no css animation)', () => {
  for (const look of ['default', 'muted']) {
    const site = emptySite('Ada', LOOK)
    site.pages[0].root.children = [inserted(look)]
    assert.deepEqual(validateSite(site, registry), [], look)
    const page = compilePage(site, 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    assert.match(page.html, /<svg[^>]*aria-label="Loading"/)
    assert.ok(!/animation|@keyframes/.test(page.css), look)
    assert.ok((page.stats.scriptBytes.timeline ?? 0) > 0, look)
  }
})

const profile = { kinds: ['column', 'shape'], blocks: ['shadcn.spinner'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = { op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.spinner', look: 'default', id: 'sp1' } as never

// Review Focus 3: core's surface profile refuses any node with a motion (validate/surface.ts:280, rule surface.motion), whatever kinds and blocks the profile lists
test('a surface refuses a spinner with surface.motion, even when its profile lists column, shape and shadcn.spinner; without shape it is also refused with surface.kind, and a profile without the block gets the same surface.motion', () => {
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  const r = made.surface.apply([op])
  assert.ok(!r.ok && r.problems.length > 0 && r.problems.every((p) => p.rule === 'surface.motion'), JSON.stringify(r))
  const narrow = createSurface({ registry, profile: { ...profile, kinds: ['column'] }, look: LOOK })
  assert.ok(narrow.ok)
  const n = narrow.surface.apply([op])
  assert.ok(!n.ok)
  assert.ok(n.problems.some((p) => p.rule === 'surface.kind'))
  const none = createSurface({ registry, profile: { ...profile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(none.ok)
  const m = none.surface.apply([op])
  assert.ok(!m.ok)
  assert.ok(m.problems.every((p) => p.rule === 'surface.motion')) // core reports the motion and not the missing block
})

test('the shadcn.spinner guide names the tier, the looks and that it spins, within 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.spinner')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/site only/i.test(g) && /surface\.motion/.test(g), 'tier')
  assert.ok(/motion runtime/.test(g), 'script')
  for (const l of ['default', 'muted']) assert.ok(g.includes(l), l)
  assert.ok(/spins/.test(g) && !/does not spin/.test(g), 'spin')
  assert.ok(/still-muted/.test(g) && /surface-safe/.test(g), 'still')
})

test('the still looks draw the same ring with no motion, and a surface accepts them while it refuses the default look (surface.motion)', () => {
  for (const [still, moving] of [['still', 'default'], ['still-muted', 'muted']]) {
    const a = inserted(still), b = inserted(moving)
    assert.equal(a.motion, undefined, still)
    const { motion: _m, ...rest } = b
    assert.deepEqual({ ...a, origin: undefined }, { ...rest, origin: undefined }, still)
    const compiled = (() => { const site = emptySite('Ada', LOOK); site.pages[0].root.children = [a]; return compilePage(site, 'home', { registry }) })()
    assert.ok(compiled.ok && compiled.stats.scriptBytes.timeline === undefined, still)
    const made = createSurface({ registry, profile, look: LOOK })
    assert.ok(made.ok)
    const ok = made.surface.apply([{ ...(op as object), look: still, id: 'st1' } as never])
    assert.ok(ok.ok, `${still}: ${JSON.stringify(!ok.ok && ok.problems)}`)
    const no = made.surface.apply([{ ...(op as object), look: moving, id: 'mv1' } as never])
    assert.ok(!no.ok && no.problems.every((p) => p.rule === 'surface.motion'), moving)
  }
})
