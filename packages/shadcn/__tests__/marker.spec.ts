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

const LOOKS = ['default', 'with-icon', 'separator', 'border', 'link']
const inserted = (look = 'default', id = 'mk1'): Node => {
  const r = insertBlock(registry, 'shadcn.marker', look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const flat = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(flat)]
const part = (root: Node, id: string): Node => flat(root).find((n) => n.id.endsWith(`.${id}`))!
const siteWith = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [n]
  return site
}

test('the default look is a row, 16 px high at least, centred, gap 8, muted-foreground, holding a 14 over 20 label', () => {
  const root = inserted()
  assert.equal(root.kind, 'row')
  assert.equal(root.name, 'Marker')
  assert.deepEqual(root.slot, {})
  const b = root.style!.base!
  assert.deepEqual([b.minHeight, b.align, b.gap, b.color], [{ n: 16, unit: 'px' }, 'center', 8, c('muted-foreground')])
  assert.deepEqual([part(root, 'label').style?.base?.size, part(root, 'label').style?.base?.lineHeight], [14, 20 / 14])
  assert.equal(root.style?.phone?.direction, 'row')
})

test('with-icon puts a 16 px fixed-width icon before the label, named by the icon setting', () => {
  const root = inserted('with-icon')
  const icon = part(root, 'icon')
  assert.deepEqual([icon.kind, icon.props?.name, icon.style?.base?.size, icon.style?.base?.width], ['icon', 'clock', 16, { n: 16, unit: 'px' }])
  assert.equal(part(set(root, 'icon', 'bell'), 'icon').props?.name, 'bell')
  assert.deepEqual(set(inserted(), 'icon', 'bell'), inserted())
})

test('separator is a grid of 1fr, the label and 1fr: two 1 px border lines, 4 px beside the label', () => {
  const root = inserted('separator')
  assert.equal(root.kind, 'grid')
  assert.deepEqual(root.style?.base?.columns, [{ fr: 1 }, 'fit', { fr: 1 }])
  assert.equal(root.style?.base?.gap, 8)
  for (const id of ['before', 'after']) assert.deepEqual([part(root, id).style?.base?.height, part(root, id).style?.base?.bg], [{ n: 1, unit: 'px' }, c('border')])
  assert.deepEqual(part(root, 'beforecell').style?.base?.padding, [0, 4, 0, 0])
  assert.deepEqual(part(root, 'aftercell').style?.base?.padding, [0, 0, 0, 4])
})

test('border has a 1 px border-colour bottom line and 8 px of padding under the label', () => {
  const b = inserted('border').style!.base!
  assert.deepEqual([b.borderBottom, b.padding], [{ width: 1, color: c('border') }, [0, 0, 8, 0]])
})

test('link is an <a> in the wrapper: underlined at offset 3, foreground on hover, linkLabel and link set it, label does not reach it', () => {
  const root = inserted('link')
  const a = part(root, 'link')
  assert.deepEqual([a.kind, a.style?.base?.underline, a.style?.base?.underlineOffset, a.style?.hover?.color], ['button', true, 3, c('foreground')])
  const l = set(set(root, 'linkLabel', 'Docs'), 'link', { url: 'https://culm.dev' })
  assert.deepEqual([part(l, 'link').props?.label, part(l, 'link').props?.link], ['Docs', { url: 'https://culm.dev' }])
  assert.deepEqual(set(inserted('link'), 'label', 'x'), inserted('link'))
  assert.deepEqual(set(inserted(), 'linkLabel', 'x'), inserted())
})

test('label applies and reads back in every look but the link', () => {
  for (const look of LOOKS.slice(0, 4)) {
    const root = set(inserted(look), 'label', 'Later')
    assert.deepEqual(part(root, 'label').props?.runs, [{ text: 'Later' }], look)
    assert.equal(readSettings(registry, root).label, 'Later', look)
  }
})

test('every look validates and compiles; the link look is an <a>', () => {
  for (const look of LOOKS) {
    const site = siteWith(inserted(look))
    assert.deepEqual(validateSite(site, registry), [], look)
    const page = compilePage(site, 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    if (look === 'link') assert.match(page.html, /<a [^>]*href=/)
  }
})

const surfaceProfile = { kinds: ['column', 'row', 'text'], blocks: ['shadcn.marker'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = (look: string) => ({ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.marker', look, id: 'mk1' }) as never

test('a surface listing column, row, text and shadcn.marker inserts the default and border looks; icon, grid and button looks need those kinds', () => {
  for (const look of ['default', 'border']) {
    const made = createSurface({ registry, profile: surfaceProfile, look: LOOK })
    assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
    const r = made.surface.apply([op(look)])
    assert.ok(r.ok, `${look}: ${JSON.stringify(!r.ok && r.problems)}`)
  }
  for (const look of ['with-icon', 'separator', 'link']) {
    const narrow = createSurface({ registry, profile: surfaceProfile, look: LOOK })
    assert.ok(narrow.ok)
    const n = narrow.surface.apply([op(look)])
    assert.ok(!n.ok, look)
    assert.ok(n.problems.every((p) => p.rule === 'surface.kind'), `${look}: ${JSON.stringify(n.problems)}`)
  }
  const none = createSurface({ registry, profile: { ...surfaceProfile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(none.ok)
  const m = none.surface.apply([op('default')])
  assert.ok(!m.ok)
  assert.equal(m.problems[0].rule, 'surface.block')
})

test('the shadcn.marker guide names the tier, the kinds and the looks, within 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.marker')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/safe in a surface/i.test(g), 'tier')
  assert.ok(/row and text kinds/.test(g), 'kinds')
  for (const l of LOOKS) assert.ok(g.includes(l), l)
})
