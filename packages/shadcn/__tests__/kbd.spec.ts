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

const inserted = (look = 'key', id = 'kb1'): Node => {
  const r = insertBlock(registry, 'shadcn.kbd', look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const flat = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(flat)]
const siteWith = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [n]
  return site
}

test('a key is a named row 20 px tall and at least 20 wide, rounded 6, muted fill and muted-foreground text, holding one 12 px text', () => {
  const root = inserted()
  assert.equal(root.kind, 'row')
  assert.equal(root.name, 'Key')
  assert.deepEqual(root.slot, {})
  const b = root.style!.base!
  assert.deepEqual([b.width, b.height, b.minWidth, b.padding, b.gap, b.radius], ['fit', { n: 20, unit: 'px' }, { n: 20, unit: 'px' }, [0, 4, 0, 4], 4, 6])
  assert.deepEqual([b.bg, b.color], [c('muted'), c('muted-foreground')])
  const text = root.children![0]
  assert.deepEqual([text.kind, text.props?.level, text.style?.base?.size, text.style?.base?.weight, text.style?.base?.lineHeight], ['text', 'span', 12, 500, 16 / 12])
})

test('the group look is a row of three keys, gap 4 and centred, each a key', () => {
  const root = inserted('group')
  assert.deepEqual([root.kind, root.style?.base?.gap, root.style?.base?.align], ['row', 4, 'center'])
  assert.equal(root.children!.length, 3)
  for (const k of root.children!) assert.deepEqual([k.kind, k.style?.base?.bg, k.style?.base?.height], ['row', c('muted'), { n: 20, unit: 'px' }])
})

test('label, label2 and label3 apply and read back; the key look skips the second and third', () => {
  const g = set(set(set(inserted('group'), 'label', 'Ctrl'), 'label2', 'Alt'), 'label3', 'Del')
  assert.deepEqual(flat(g).filter((n) => n.kind === 'text').map((n) => n.props?.runs), [[{ text: 'Ctrl' }], [{ text: 'Alt' }], [{ text: 'Del' }]])
  assert.deepEqual([readSettings(registry, g).label, readSettings(registry, g).label2, readSettings(registry, g).label3], ['Ctrl', 'Alt', 'Del'])
  const k = set(inserted(), 'label', 'Esc')
  assert.equal(readSettings(registry, k).label, 'Esc')
  assert.deepEqual(set(inserted(), 'label2', 'x'), inserted())
})

test('both looks validate and compile', () => {
  for (const look of ['key', 'group']) {
    const site = siteWith(inserted(look))
    assert.deepEqual(validateSite(site, registry), [], look)
    const page = compilePage(site, 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  }
})

const surfaceProfile = { kinds: ['column', 'row', 'text'], blocks: ['shadcn.kbd'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = { op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.kbd', look: 'group', id: 'kb1' } as never

test('a surface listing column, row, text and shadcn.kbd inserts it; without row it is refused with surface.kind, without the block with surface.block', () => {
  const made = createSurface({ registry, profile: surfaceProfile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  const r = made.surface.apply([op])
  assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
  const narrow = createSurface({ registry, profile: { ...surfaceProfile, kinds: ['column', 'text'] }, look: LOOK })
  assert.ok(narrow.ok)
  const n = narrow.surface.apply([op])
  assert.ok(!n.ok)
  assert.ok(n.problems.every((p) => p.rule === 'surface.kind'))
  const none = createSurface({ registry, profile: { ...surfaceProfile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(none.ok)
  const m = none.surface.apply([op])
  assert.ok(!m.ok)
  assert.equal(m.problems[0].rule, 'surface.block')
})

test('the shadcn.kbd guide names the tier, the kinds and the missing <kbd> element, within 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.kbd')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/safe in a surface/i.test(g), 'tier')
  assert.ok(/column, row and text kinds/.test(g), 'kinds')
  assert.ok(/not a <kbd> element/.test(g), 'element')
})
