import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { c } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (block: string, look: string, id = 'av1'): Node => {
  const r = insertBlock(registry, block, look, id)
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
const nodes = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(nodes)]
const find = (n: Node, id: string) => nodes(n).find((x) => x.id === id)!
const px = (n: number) => ({ n, unit: 'px' })
const dims = (n: Node) => [n.style!.base!.width, n.style!.base!.minWidth, n.style!.base!.height]
const words = (n: Node) => (n.props?.runs as { text: string }[])[0].text

// Deliberate departure from shadcn: an unclipped relative wrapper holds the clipped circle and the badge, so the badge is whole (exact-avatar.spec.ts measures it)
test('the image avatar is an unclipped relative 32 px wrapper holding the clipped circle that holds the picture, and a hidden badge', () => {
  const root = inserted('shadcn.avatar', 'image')
  assert.deepEqual([root.kind, root.name, root.slot], ['box', 'Avatar', {}])
  assert.deepEqual(root.style!.base, { position: 'relative', width: px(32), minWidth: px(32), height: px(32) })
  assert.deepEqual(root.children!.map((n) => [n.kind, n.id]), [['box', 'av1.circle'], ['box', 'av1.badge']])
  const circle = find(root, 'av1.circle')
  assert.deepEqual([circle.style!.base!.radius, circle.style!.base!.overflow, circle.style!.base!.width, circle.style!.base!.height], [999, 'clip', 'fill', 'fill'])
  assert.deepEqual(circle.children!.map((n) => n.id), ['av1.image', 'av1.plate'])
  assert.equal(find(root, 'av1.badge').style!.base!.hidden, true)
})

// core draws a photo plate for an image with no src, and a span an image's style cannot centre when it has props.fallback (kinds.ts:491-509, compile/elementsText.ts:187-199): the image look holds the picture (hidden until it has an address) and the fallback's own plate (shown until it has one)
test('the image look holds the picture, hidden, and the initials on their own plate, and src shows exactly one of them', () => {
  const root = inserted('shadcn.avatar', 'image')
  assert.deepEqual(find(root, 'av1.circle').children!.map((n) => n.id), ['av1.image', 'av1.plate'])
  assert.equal(find(root, 'av1.image').style!.base!.hidden, true)
  assert.equal(find(root, 'av1.plate').style!.base!.hidden, undefined)
  assert.deepEqual(find(root, 'av1.plate').style!.base, find(inserted('shadcn.avatar', 'fallback'), 'av1.fb').style!.base)
  assert.equal(words(find(root, 'av1.plateinitials')), 'CN')
  const withSrc = set(root, 'src', 'https://example.com/a.jpg')
  assert.deepEqual([find(withSrc, 'av1.image').style!.base!.hidden, find(withSrc, 'av1.plate').style!.base!.hidden], [undefined, true])
  const cleared = set(withSrc, 'src', '')
  assert.deepEqual([find(cleared, 'av1.image').style!.base!.hidden, find(cleared, 'av1.plate').style!.base!.hidden, find(cleared, 'av1.image').props!.src], [true, undefined, undefined])
  assert.equal(isAsInserted(registry, cleared), true)
  // initials write both looks' text
  assert.equal(words(find(set(root, 'initials', 'LR'), 'av1.plateinitials')), 'LR')
  // a src on the fallback look has no picture to show and leaves the initials alone
  assert.equal(find(set(inserted('shadcn.avatar', 'fallback'), 'src', 'https://example.com/a.jpg'), 'av1.fb').style!.base!.hidden, undefined)
})

// AvatarFallback is its own node with the fill: initials straight on the avatar's clipped fill are 17 to 102 px over (exact-avatar.spec.ts)
test('the fallback avatar holds the fallback node (the muted fill, centred 14 px initials in muted-foreground), and the avatar itself has no fill', () => {
  const root = inserted('shadcn.avatar', 'fallback')
  assert.equal(root.kind, 'row')
  assert.equal(root.style!.base!.bg, undefined)
  assert.deepEqual([root.style!.base!.overflow, root.style!.base!.radius], [undefined, undefined])
  assert.deepEqual(root.children!.map((n) => n.id), ['av1.circle', 'av1.badge'])
  assert.deepEqual([find(root, 'av1.circle').style!.base!.overflow, find(root, 'av1.circle').children!.map((n) => n.id)], ['clip', ['av1.fb']])
  const fb = find(root, 'av1.fb')
  assert.deepEqual(fb.style!.base, { width: 'fill', height: 'fill', radius: 999, bg: c('muted'), justify: 'center', align: 'center' })
  const t = find(root, 'av1.initials')
  assert.deepEqual([words(t), t.style!.base!.size, t.style!.base!.lineHeight, t.style!.base!.color], ['CN', 14, 20 / 14, c('muted-foreground')])
})

test('the badge is a primary dot at the bottom right with a 2 px background ring, 10 px by default', () => {
  const b = find(inserted('shadcn.avatar', 'fallback'), 'av1.badge').style!.base!
  assert.deepEqual([b.position, b.inset, b.z, b.radius, b.bg, b.width, b.height], ['absolute', { right: px(0), bottom: px(0) }, 10, 999, c('primary'), px(10), px(10)])
  assert.deepEqual(b.shadow, [{ x: 0, y: 0, blur: 0, spread: 2, color: c('background') }])
})

test('size writes the avatar, its initials and its badge: default 32 / 14 px / 10, sm 24 / 12 px over 16 / 8, lg 40 / 14 / 12, and reads back', () => {
  for (const [size, box, fs, line, badge] of [['default', 32, 14, 20, 10], ['sm', 24, 12, 16, 8], ['lg', 40, 14, 20, 12]] as const) {
    const root = set(inserted('shadcn.avatar', 'fallback'), 'size', size)
    assert.deepEqual(dims(root), [px(box), px(box), px(box)], size)
    const t = find(root, 'av1.initials').style!.base!
    assert.deepEqual([t.size, t.lineHeight], [fs, line / fs], size)
    assert.deepEqual(dims(find(root, 'av1.badge')), [px(badge), px(badge), px(badge)], size)
    assert.equal(readSettings(registry, root).size, size)
    assert.deepEqual(validateSite(siteWith(root), registry), [], size)
  }
  assert.equal(isAsInserted(registry, set(inserted('shadcn.avatar', 'fallback'), 'size', 'default')), true)
  // the image look has its own plate text and no initials node
  const img = set(inserted('shadcn.avatar', 'image'), 'size', 'sm')
  assert.deepEqual(dims(img), [px(24), px(24), px(24)])
  assert.equal(find(img, 'av1.initials'), undefined)
  assert.deepEqual([find(img, 'av1.plateinitials').style!.base!.size, find(img, 'av1.plateinitials').style!.base!.lineHeight], [12, 16 / 12])
  assert.equal(isAsInserted(registry, set(inserted('shadcn.avatar', 'image'), 'size', 'default')), true)
})

test('badge shows and hides the dot, initials, src and alt write their nodes', () => {
  let root = inserted('shadcn.avatar', 'fallback')
  root = set(root, 'badge', 'show')
  assert.equal(find(root, 'av1.badge').style!.base!.hidden, undefined)
  root = set(root, 'badge', '')
  assert.equal(find(root, 'av1.badge').style!.base!.hidden, true)
  assert.equal(isAsInserted(registry, root), true)
  assert.equal(words(find(set(root, 'initials', 'LR'), 'av1.initials')), 'LR')
  let img = set(set(inserted('shadcn.avatar', 'image'), 'src', 'https://example.com/a.jpg'), 'alt', 'Ada')
  assert.deepEqual([find(img, 'av1.image').props!.src, find(img, 'av1.image').props!.alt], ['https://example.com/a.jpg', 'Ada'])
  img = set(img, 'src', '')
  assert.equal(find(img, 'av1.image').props!.src, undefined)
})

test('the group is a row of three overlapping avatars (8 px, a background ring) and a count with its own ring, 32 px each', () => {
  const root = inserted('shadcn.avatar-group', 'default')
  assert.deepEqual([root.kind, root.name], ['row', 'Avatar group'])
  assert.deepEqual(root.children!.map((n) => n.id), ['av1.a1', 'av1.a2', 'av1.a3', 'av1.count'])
  for (const id of ['a1', 'a2', 'a3']) {
    const a = find(root, `av1.${id}`).style!.base!
    assert.deepEqual([a.margin, a.shadow, a.radius, a.overflow], [[0, -8, 0, 0], [{ x: 0, y: 0, blur: 0, spread: 2, color: c('background') }], 999, 'clip'], id)
  }
  const count = find(root, 'av1.count').style!.base!
  assert.deepEqual([count.bg, count.margin, count.overflow, count.width], [c('muted'), undefined, undefined, px(32)])
  assert.deepEqual(find(root, 'av1.countt').style!.base!.color, c('muted-foreground'))
})

test('the group size sizes every avatar and the count; the initials follow (12 px at sm) and the count text stays 14 px', () => {
  for (const [size, box, fs] of [['sm', 24, 12], ['lg', 40, 14]] as const) {
    const root = set(inserted('shadcn.avatar-group', 'default'), 'size', size)
    for (const id of ['a1', 'a2', 'a3', 'count']) assert.deepEqual(dims(find(root, `av1.${id}`)), [px(box), px(box), px(box)], `${size} ${id}`)
    assert.equal(find(root, 'av1.a2t').style!.base!.size, fs, size)
    assert.equal(find(root, 'av1.countt').style!.base!.size, 14, size)
    assert.equal(find(root, 'av1.root'), undefined)
    assert.equal(root.style!.base!.width, undefined, 'the group row itself is not sized')
    assert.equal(readSettings(registry, root).size, size)
  }
})

test('every look validates, compiles and holds only palette colours', () => {
  for (const [block, look] of [['shadcn.avatar', 'image'], ['shadcn.avatar', 'fallback'], ['shadcn.avatar-group', 'default']] as const) {
    const root = inserted(block, look)
    assert.deepEqual(validateSite(siteWith(root), registry), [], look)
    const page = compilePage(siteWith(root), 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    const s = JSON.stringify(root)
    assert.ok(!/#[0-9a-fA-F]{3,8}"/.test(s), look)
    assert.ok(!s.replace(/"style":"shadcn-[a-z0-9-]+"/g, '').includes('"style":"'), look)
  }
})

const profile = { kinds: ['column', 'box', 'row', 'text', 'image'], blocks: ['shadcn.avatar', 'shadcn.avatar-group'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = (block: string, look: string, id = 'av1') => ({ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block, look, id }) as never

test('a surface inserts them; without image the image look is refused with surface.kind, without the block with surface.block', () => {
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  for (const [i, [b, l]] of [['shadcn.avatar', 'image'], ['shadcn.avatar', 'fallback'], ['shadcn.avatar-group', 'default']].entries()) {
    const r = made.surface.apply([op(b, l, `av${i + 1}`)])
    assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
  }
  const narrow = createSurface({ registry, profile: { ...profile, kinds: ['column', 'box', 'row', 'text'] }, look: LOOK })
  assert.ok(narrow.ok)
  const n = narrow.surface.apply([op('shadcn.avatar', 'image')])
  assert.ok(!n.ok)
  assert.ok(n.problems.every((p) => p.rule === 'surface.kind'))
  // the image look holds the initials plate: box and image alone refuse it, on the plate and its text
  const boxImage = createSurface({ registry, profile: { ...profile, kinds: ['column', 'box', 'image'] }, look: LOOK })
  assert.ok(boxImage.ok)
  const bi = boxImage.surface.apply([op('shadcn.avatar', 'image')])
  assert.ok(!bi.ok)
  assert.deepEqual([...new Set(bi.problems.map((p) => p.nodeId))].sort(), ['av1.plate', 'av1.plateinitials'])
  // the fallback look needs row and text (and box for its badge) but not image
  const noImage = createSurface({ registry, profile: { ...profile, kinds: ['column', 'box', 'row', 'text'] }, look: LOOK })
  assert.ok(noImage.ok)
  const nf = noImage.surface.apply([op('shadcn.avatar', 'fallback')])
  assert.ok(nf.ok, JSON.stringify(!nf.ok && nf.problems))
  const none = createSurface({ registry, profile: { ...profile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(none.ok)
  const m = none.surface.apply([op('shadcn.avatar-group', 'default')])
  assert.ok(!m.ok)
  assert.equal(m.problems[0].rule, 'surface.block')
})

test('the guides name the tier, the kinds, the looks and the settings, within 500 characters', () => {
  const a = registry.blocks().find((b) => b.id === 'shadcn.avatar')!.guide!
  const g = registry.blocks().find((b) => b.id === 'shadcn.avatar-group')!.guide!
  for (const t of [a, g]) assert.ok(t.length <= 500 && /safe in a surface/i.test(t), t)
  for (const w of ['image', 'fallback', 'size', 'badge', 'initials', 'src', 'alt', 'whole']) assert.ok(a.includes(w), w)
  assert.ok(/does not swap/.test(a))
  for (const w of ['size', '+3', 'row and text kinds']) assert.ok(g.includes(w), w)
})
