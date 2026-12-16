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

const inserted = (look = 'line', id = 'sk1'): Node => {
  const r = insertBlock(registry, 'shadcn.skeleton', look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const px = (n: number) => ({ n, unit: 'px' })

test('the three looks are named boxes in the accent colour at shadcn\'s doc sizes and radii', () => {
  for (const [look, w, h, r] of [['line', 250, 16, 8], ['circle', 48, 48, 999], ['card', 250, 125, 14]] as const) {
    const root = inserted(look)
    assert.deepEqual([root.kind, root.name, root.slot], ['box', 'Skeleton', {}], look)
    const b = root.style!.base!
    assert.deepEqual([b.width, b.height, b.radius, b.bg], [px(w), px(h), r, c('accent')], look)
  }
})

test('width and height set the size in px and read back', () => {
  const s = set(set(inserted(), 'width', 120), 'height', 24)
  assert.deepEqual([s.style!.base!.width, s.style!.base!.height], [px(120), px(24)])
  assert.deepEqual([readSettings(registry, s).width, readSettings(registry, s).height], [120, 24])
})

test('a width of 0 or past 1600 is held to 1 to 1600 px (the setting clamps)', () => {
  assert.deepEqual(set(inserted(), 'width', 0).style!.base!.width, px(1))
  assert.deepEqual(set(inserted(), 'width', 1601).style!.base!.width, px(1600))
})

const PULSE = { trigger: 'load', repeat: 'loop', steps: [{ target: 'self', from: { opacity: 1 }, to: { opacity: 0.5 }, durationMs: 1000, ease: 'linear' }, { target: 'self', from: { opacity: 0.5 }, to: { opacity: 1 }, durationMs: 1000, ease: 'linear' }] }

test('every look pulses opacity 1 to 0.5 to 1 over 2 s, forever: a looping motion of two 1,000 ms steps on the box itself', () => {
  for (const look of ['line', 'circle', 'card']) assert.deepEqual(inserted(look).motion, PULSE, look)
})

test('every look validates and compiles with core\'s motion runtime (a tier 2 script, no css animation)', () => {
  for (const look of ['line', 'circle', 'card']) {
    const site = emptySite('Ada', LOOK)
    site.pages[0].root.children = [inserted(look)]
    assert.deepEqual(validateSite(site, registry), [], look)
    const page = compilePage(site, 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    assert.ok(!/animation|@keyframes/.test(page.css), look)
    assert.ok((page.stats.scriptBytes.timeline ?? 0) > 0, look)
  }
})

const profile = { kinds: ['column', 'box'], blocks: ['shadcn.skeleton'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = { op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.skeleton', look: 'line', id: 'sk1' } as never

// Review Focus 3: core's surface profile refuses any node with a motion (validate/surface.ts:280, rule surface.motion), whatever kinds and blocks the profile lists
test('a surface refuses a skeleton with surface.motion, even when its profile lists column, box and shadcn.skeleton; without box it is also refused with surface.kind, and a profile without the block gets the same surface.motion', () => {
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

test('the shadcn.skeleton guide names the tier, the kind, the looks and that it pulses, within 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.skeleton')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/site only/i.test(g) && /surface\.motion/.test(g), 'tier')
  assert.ok(/motion runtime/.test(g), 'script')
  for (const l of ['line', 'circle', 'card']) assert.ok(g.includes(l), l)
  assert.ok(/pulses/.test(g) && !/does not pulse/.test(g), 'pulse')
  assert.ok(/still/.test(g) && /surface-safe/.test(g), 'still')
})

test('the still look is the line with no motion, and a surface accepts it while it refuses the pulsing looks (surface.motion)', () => {
  const a = inserted('still'), { motion: _m, ...line } = inserted('line')
  assert.equal(a.motion, undefined)
  assert.deepEqual({ ...a, origin: undefined }, { ...line, origin: undefined })
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [a]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok && compiled.stats.scriptBytes.timeline === undefined)
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok)
  const ok = made.surface.apply([{ ...(op as object), look: 'still', id: 'st1' } as never])
  assert.ok(ok.ok, JSON.stringify(!ok.ok && ok.problems))
  for (const look of ['line', 'circle', 'card']) {
    const no = made.surface.apply([{ ...(op as object), look, id: `mv${look}` } as never])
    assert.ok(!no.ok && no.problems.every((p) => p.rule === 'surface.motion'), look)
  }
})
