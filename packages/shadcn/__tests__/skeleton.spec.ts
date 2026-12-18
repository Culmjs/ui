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

test('every pulsing look takes core\'s CSS loop: animate pulse on the box itself, and no motion', () => {
  for (const look of ['line', 'circle', 'card']) {
    const n = inserted(look)
    assert.equal(n.style!.base!.animate, 'pulse', look)
    assert.equal(n.motion, undefined, look)
  }
})

test('every look validates and compiles with a css pulse (2 s, core\'s sine curve): a keyframe rule and no motion script', () => {
  for (const look of ['line', 'circle', 'card']) {
    const site = emptySite('Ada', LOOK)
    site.pages[0].root.children = [inserted(look)]
    assert.deepEqual(validateSite(site, registry), [], look)
    const page = compilePage(site, 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    assert.match(page.css, /@keyframes s-lp-pulse\{50%\{opacity:\.5\}\}/, look)
    assert.match(page.css, /animation:s-lp-pulse 2s cubic-bezier\(0\.4,0,0\.6,1\) infinite/, look)
    assert.equal(page.stats.scriptBytes.timeline, undefined, look)
  }
})

const profile = { kinds: ['column', 'box'], blocks: ['shadcn.skeleton'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = { op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.skeleton', look: 'line', id: 'sk1' } as never

// core Task 1.10: animate is a style decl, not a motion, so a surface takes it
test('a surface takes every look of the skeleton; without the box kind it is refused with surface.kind, without the block with surface.block', () => {
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  for (const [i, look] of ['line', 'circle', 'card', 'still'].entries()) {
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

test('the shadcn.skeleton guide names the kind, the looks and that it pulses in css, within 500 characters, with no script and no site-only tier', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.skeleton')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(!/surface\.motion|motion runtime|site only/i.test(g), 'no old tier')
  assert.ok(/css/i.test(g) && /no script/i.test(g) && /safe in a surface/i.test(g), 'css, no script, surface')
  for (const l of ['line', 'circle', 'card', 'still']) assert.ok(g.includes(l), l)
  assert.ok(/pulses/.test(g) && !/does not pulse/.test(g), 'pulse')
})

test('the still look is the line with no animate, and compiles with no loop', () => {
  const a = inserted('still'), line = inserted('line')
  assert.equal(a.style!.base!.animate, undefined)
  assert.equal(a.motion, undefined)
  const { animate: _a, ...base } = line.style!.base!
  assert.deepEqual({ ...a, origin: undefined }, { ...line, style: { ...line.style, base }, origin: undefined })
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [a]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok && !/s-lp-pulse/.test(compiled.css))
})
