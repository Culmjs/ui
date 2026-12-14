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

const inserted = (id = 'al1'): Node => {
  const r = insertBlock(registry, 'shadcn.alert', 'default', id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const flat = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(flat)]
const texts = (n: Node) => flat(n).filter((c) => c.kind === 'text')
const siteWith = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [n]
  return site
}

test('the root is a named aside column with an empty slot, holding a title and a body text', () => {
  const root = inserted()
  assert.equal(root.kind, 'column')
  assert.equal(root.name, 'Alert')
  assert.equal(root.props?.as, 'aside')
  assert.deepEqual(root.slot, {})
  const [title, body] = root.children!
  assert.deepEqual([title.kind, title.props?.level, title.style?.base?.weight], ['text', 'p', 600])
  assert.deepEqual([body.kind, body.props?.level], ['text', 'p'])
})

test('the alert validates and compiles to an <aside>', () => {
  const site = siteWith(inserted())
  assert.deepEqual(validateSite(site, registry), [])
  const page = compilePage(site, 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  assert.match(page.html, /<aside class="c\d+">/)
})

test('title and body apply and read back', () => {
  const root = set(set(inserted(), 'title', 'Heads up'), 'body', 'Something happened.')
  const s = readSettings(registry, root)
  assert.equal(s.title, 'Heads up')
  assert.equal(s.body, 'Something happened.')
})

test('info is an accentSoft box with a 1 px line border and ink text throughout', () => {
  const root = set(inserted(), 'variant', 'info')
  assert.equal(root.style?.base?.bg, 'accentSoft')
  assert.deepEqual(root.style?.base?.border, { width: 1, color: 'line' })
  for (const t of texts(root)) assert.equal(t.style?.base?.color, 'ink', t.id)
  assert.equal(readSettings(registry, root).variant, 'info')
  assert.equal(readSettings(registry, inserted()).variant, 'info')
})

test('danger is a DANGER fill and both texts are DANGER ink', () => {
  const root = set(inserted(), 'variant', 'danger')
  assert.equal(root.style?.base?.bg, DANGER.bg)
  assert.equal(texts(root).length, 2)
  for (const t of texts(root)) assert.equal(t.style?.base?.color, DANGER.ink, t.id)
  assert.equal(readSettings(registry, root).variant, 'danger')
})

test('going danger to info restores ink on both texts, the soft fill and the border', () => {
  const back = set(set(inserted(), 'variant', 'danger'), 'variant', 'info')
  assert.deepEqual(back, inserted())
  assert.equal(readSettings(registry, back).variant, 'info')
})

test('both variants validate', () => {
  for (const v of ['info', 'danger']) assert.deepEqual(validateSite(siteWith(set(inserted(), 'variant', v)), registry), [], v)
})

const surfaceProfile = { kinds: ['column', 'text'], blocks: ['shadcn.alert'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = { op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.alert', look: 'default', id: 'al1' } as never

test('a surface listing column, text and shadcn.alert inserts it; without text it is refused with surface.kind', () => {
  const made = createSurface({ registry, profile: surfaceProfile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  const r = made.surface.apply([op])
  assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
  const narrow = createSurface({ registry, profile: { ...surfaceProfile, kinds: ['column'] }, look: LOOK })
  assert.ok(narrow.ok)
  const n = narrow.surface.apply([op])
  assert.ok(!n.ok)
  assert.ok(n.problems.every((p) => p.rule === 'surface.kind'))
})

test('the shadcn.alert guide names the tier, the kinds and the aside limit, within 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.alert')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/safe in a surface/i.test(g), 'tier')
  assert.ok(/column and text kinds/.test(g), 'kinds')
  assert.ok(/aside/.test(g) && /no alert role/.test(g), 'role limit')
})
