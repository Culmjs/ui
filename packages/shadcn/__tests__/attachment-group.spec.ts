import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const ID = 'shadcn.attachment-group'
const LOOKS = ['group', 'gallery']
const inserted = (look = 'group', id = 'at1'): Node => {
  const r = insertBlock(registry, ID, look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const nodes = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(nodes)]
const find = (n: Node, id: string) => nodes(n).find((x) => x.id === `at1.${id}`)!
const px = (n: number) => ({ n, unit: 'px' })
const siteWith = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [n]
  return site
}

test('the block has the looks group and gallery and one setting, src: the settings of a single card are not here', () => {
  const b = registry.block(ID)!
  assert.deepEqual(b.looks.map((l) => l.id), LOOKS)
  assert.deepEqual(b.settings.map((s) => s.key), ['src'])
  const attachment = registry.block('shadcn.attachment')!
  assert.deepEqual(attachment.looks.map((l) => l.id), ['default', 'image'])
})

test('no setting of shadcn.attachment restyles the row of the group or gallery: the keys of a card are refused and src leaves the row\'s style as it was', () => {
  for (const look of LOOKS) {
    const root = inserted(look)
    for (const key of ['state', 'size', 'orientation', 'width', 'title', 'description', 'trigger', 'actions']) {
      const r = applySetting(registry, root, key, key === 'state' ? 'idle' : key === 'size' ? 'sm' : key === 'orientation' ? 'vertical' : key === 'width' ? 'fill' : 'x')
      assert.ok(!r.ok, `${look} ${key} is a setting of the group block`)
    }
    const r = applySetting(registry, root, 'src', 'https://x.test/a.png')
    assert.ok(r.ok)
    assert.deepEqual(r.root.style, root.style, look)
  }
})

test('the group look is three 256 px cards in a scrolling snap row of 12 px gap; the gallery five 120 px vertical pictures without actions', () => {
  const g = inserted('group')
  assert.deepEqual([g.kind, g.style!.base!.overflow, g.style!.base!.snap, g.style!.base!.gap, g.style!.base!.padding], ['row', 'scroll-x', true, 12, [4, 0, 4, 0]])
  assert.deepEqual(g.children!.map((k) => [k.style!.base!.width, k.style!.base!.minWidth]), Array(3).fill([px(256), px(256)]))
  const gal = inserted('gallery')
  assert.equal(gal.children!.length, 5)
  for (const [k, card] of gal.children!.entries()) {
    assert.deepEqual([card.style!.base!.direction, card.style!.base!.width, find(gal, `hbox${k + 1}`).style!.base!.hidden, find(gal, `vbox${k + 1}`).style!.base!.hidden, find(gal, `actions${k + 1}`).style!.base!.hidden], ['column', px(120), true, undefined, true])
  }
})

test('src is the address of every picture of the group and the gallery, and an empty src takes them off', () => {
  const set = (root: Node, v: string) => {
    const r = applySetting(registry, root, 'src', v)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    return r.root
  }
  const gallery = set(inserted('gallery'), 'https://x.test/a.png')
  assert.deepEqual([1, 2, 3, 4, 5].map((k) => find(gallery, `vimage${k}`).props!.src), Array(5).fill('https://x.test/a.png'))
  const group = set(inserted('group'), 'https://x.test/a.png')
  assert.equal(find(group, 'image2').props!.src, 'https://x.test/a.png')
  assert.equal(find(set(group, ''), 'image2').props!.src, undefined)
})

test('a card of the group is shadcn.attachment\'s tree with its ids numbered (the same styles as the single image look at its width)', () => {
  const single = insertBlock(registry, 'shadcn.attachment', 'image', 'at1')
  assert.ok(single.ok)
  const card = find(inserted('group'), 'photo2')
  const own = nodes(single.root).find((x) => x.id === 'at1.photo')!
  assert.deepEqual(card.style, own.style)
})

test('every look validates and compiles', () => {
  for (const [i, look] of LOOKS.entries()) {
    const root = inserted(look, `at${i}`)
    assert.deepEqual(validateSite(siteWith(root), registry), [], look)
    const page = compilePage(siteWith(root), 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : `${look} ${JSON.stringify(page.problems)}`)
  }
})

const profile = { kinds: ['column', 'text', 'row', 'box', 'icon', 'image', 'shape', 'button'], blocks: [ID], layout: 'desktop' as const, elements: 120, depth: 8 }
const op = (look: string, id: string) => ({ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: ID, look, id }) as never
test('a surface inserts both looks; without the button kind it is refused with surface.kind, without the block with surface.block', () => {
  for (const [i, look] of LOOKS.entries()) {
    const r = createSurface({ registry, profile, look: LOOK })
    assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
    const a = r.surface.apply([op(look, `x${i}`)])
    assert.ok(a.ok, `${look}: ${JSON.stringify(!a.ok && a.problems)}`)
  }
  const narrow = createSurface({ registry, profile: { ...profile, kinds: profile.kinds.filter((k) => k !== 'button') }, look: LOOK })
  assert.ok(narrow.ok)
  const n = narrow.surface.apply([op('group', 'x1')])
  assert.ok(!n.ok && n.problems.every((p) => p.rule === 'surface.kind'))
  const none = createSurface({ registry, profile: { ...profile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(none.ok)
  const m = none.surface.apply([op('group', 'x1')])
  assert.ok(!m.ok)
  assert.equal(m.problems[0].rule, 'surface.block')
})

test('the guide names the looks, the setting and the surface tier, within 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === ID)!.guide!
  assert.ok(g.length <= 500 && /safe in a surface/i.test(g), g)
  for (const w of [...LOOKS, 'src', 'shadcn.attachment']) assert.ok(g.includes(w), w)
})

// A button hidden in both looks (the block has no setting that shows it) can never be read by check, so it has no entry; one that is drawn has.
test('the ui plug-in allows a tap target below 44 px on every button of both looks that is drawn (numbered parts of the group and gallery)', () => {
  const drawn = new Set<string>(), hidden = new Set<string>()
  const visit = (n: Node, off: boolean) => {
    const off2 = off || n.style?.base?.hidden === true
    if (n.kind === 'button') (off2 ? hidden : drawn).add(n.id.replace('at1.', ''))
    for (const c of n.children ?? []) visit(c, off2)
  }
  for (const look of LOOKS) visit(inserted(look), false)
  assert.deepEqual([...drawn].sort(), ['a21', 'a22', 'a23'])
  assert.ok(hidden.size >= 10, [...hidden].join())
  for (const part of drawn) assert.ok(ui.allow!.some((a) => a.rule === 'tap-target' && a.block === ID && a.part === part), part)
  for (const a of ui.allow!.filter((a) => a.block === ID)) assert.ok(drawn.has(a.part!), `${a.part} is not drawn`)
})
