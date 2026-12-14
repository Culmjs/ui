import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { DANGER } from '../src/tokens.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (id = 'bd1'): Node => {
  const r = insertBlock(registry, 'shadcn.badge', 'default', id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const siteWith = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [n]
  return site
}

test('the root is a named span text, as wide as its word, with a pill radius, and an empty slot', () => {
  const root = inserted()
  assert.equal(root.kind, 'text')
  assert.equal(root.name, 'Badge')
  assert.deepEqual(root.slot, {})
  assert.equal(root.props?.level, 'span')
  assert.equal(root.style?.base?.width, 'fit')
  assert.equal(root.style?.base?.radius, 999)
})

test('the badge validates on emptySite and compiles to a span', () => {
  const site = siteWith(inserted())
  assert.deepEqual(validateSite(site, registry), [])
  const page = compilePage(site, 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  assert.match(page.html, /<span class="c\d+">New<\/span>/)
})

test('label applies and reads back', () => {
  const root = set(inserted(), 'label', 'Beta')
  assert.deepEqual(root.props?.runs, [{ text: 'Beta' }])
  assert.equal(readSettings(registry, root).label, 'Beta')
})

test('each variant applies and reads back, soft by default', () => {
  assert.equal(readSettings(registry, inserted()).variant, 'soft')
  for (const v of ['soft', 'outline', 'danger']) assert.equal(readSettings(registry, set(inserted(), 'variant', v)).variant, v, v)
})

test('soft is an accentSoft fill with ink text', () => {
  const b = set(inserted(), 'variant', 'soft').style!.base!
  assert.equal(b.bg, 'accentSoft')
  assert.equal(b.color, 'ink')
  assert.equal(b.border, undefined)
})

test('outline is a 1 px line border, ink text, no fill', () => {
  const b = set(inserted(), 'variant', 'outline').style!.base!
  assert.deepEqual(b.border, { width: 1, color: 'line' })
  assert.equal(b.bg, undefined)
  assert.equal(b.color, 'ink')
})

test('danger is a DANGER fill with DANGER ink text, and going back to soft clears the border and restores the fill', () => {
  const d = set(inserted(), 'variant', 'danger')
  assert.equal(d.style?.base?.bg, DANGER.bg)
  assert.equal(d.style?.base?.color, DANGER.ink)
  const back = set(set(d, 'variant', 'outline'), 'variant', 'soft')
  assert.equal(back.style?.base?.bg, 'accentSoft')
  assert.equal(back.style?.base?.border, undefined)
  assert.equal(readSettings(registry, back).variant, 'soft')
})

test('every variant validates on emptySite', () => {
  for (const v of ['soft', 'outline', 'danger']) assert.deepEqual(validateSite(siteWith(set(inserted(), 'variant', v)), registry), [], v)
})

const surfaceProfile = { kinds: ['column', 'text'], blocks: ['shadcn.badge'], layout: 'desktop' as const, elements: 40, depth: 8 }

test('a surface listing the text kind and shadcn.badge inserts it, and one without the block refuses it', () => {
  const made = createSurface({ registry, profile: surfaceProfile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  const op = { op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.badge', look: 'default', id: 'bd1' } as never
  const r = made.surface.apply([op])
  assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
  const narrow = createSurface({ registry, profile: { ...surfaceProfile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(narrow.ok)
  const n = narrow.surface.apply([op])
  assert.ok(!n.ok)
  assert.equal(n.problems[0].rule, 'surface.block')
})

test('the shadcn.badge guide names the tier and the kind, within 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.badge')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/safe in a surface/i.test(g), 'tier')
  assert.ok(/text kind/.test(g), 'kinds')
})
