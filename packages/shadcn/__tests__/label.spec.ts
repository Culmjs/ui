import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (id = 'lb1'): Node => {
  const r = insertBlock(registry, 'shadcn.label', 'default', id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}

test('the default is a named text node: 14 px over 14, weight 500, no colour of its own', () => {
  const root = inserted()
  assert.deepEqual([root.kind, root.name, root.slot, root.props?.level], ['text', 'Label', {}, 'p'])
  assert.deepEqual(root.style!.base, { size: 14, lineHeight: 1, weight: 500 })
})

test('text and disabled apply and read back; disabled draws opacity 0.5 and false clears it', () => {
  const n = set(set(inserted(), 'text', 'Your name'), 'disabled', true)
  assert.deepEqual(n.props?.runs, [{ text: 'Your name' }])
  assert.equal(n.style!.base!.opacity, 0.5)
  assert.deepEqual([readSettings(registry, n).text, readSettings(registry, n).disabled], ['Your name', true])
  assert.deepEqual(set(n, 'disabled', false).style!.base, inserted().style!.base)
})

test('it validates and compiles as a paragraph on a site', () => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [inserted()]
  assert.deepEqual(validateSite(site, registry), [])
  const page = compilePage(site, 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  assert.match(page.html, /<p class="\w+">Email<\/p>/)
})

test('tier: surface-safe with the column and text kinds, refused without text', () => {
  const op = { op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.label', look: 'default', id: 'lb1' } as never
  const profile = (kinds: string[]) => ({ kinds, blocks: ['shadcn.label'], layout: 'desktop' as const, elements: 40, depth: 8 })
  const ok = createSurface({ registry, profile: profile(['column', 'text']), look: LOOK })
  assert.ok(ok.ok)
  assert.ok(ok.surface.apply([op]).ok)
  const no = createSurface({ registry, profile: profile(['column']), look: LOOK })
  assert.ok(no.ok)
  const r = no.surface.apply([op])
  assert.ok(!r.ok && r.problems.every((p) => p.rule === 'surface.kind'))
})

test('the guide is at most 500 characters', () => {
  assert.ok(registry.blocks().find((b) => b.id === 'shadcn.label')!.guide!.length <= 500)
})
