import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { c } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const LOOKS = ['default', 'bubbles', 'header-footer', 'actions', 'group']
const inserted = (look = 'default', id = 'me1', block = 'shadcn.message'): Node => {
  const r = insertBlock(registry, block, look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : `${key}=${String(value)} ${JSON.stringify(r.problems)}`)
  return r.root
}
const nodes = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(nodes)]
const find = (n: Node, id: string) => nodes(n).find((x) => x.id === `me1.${id}`)!
const px = (n: number) => ({ n, unit: 'px' })
const siteWith = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [n]
  return site
}

test('the block has the looks default, bubbles, header-footer, actions and group', () => {
  assert.deepEqual(registry.block('shadcn.message')!.looks.map((l) => l.id), LOOKS)
})

test('a message is a row of 8 px gap, 14 px text over 20, holding the avatar column then a content column of 10 px gap that fills what is left', () => {
  const root = inserted()
  assert.deepEqual([root.kind, root.style!.base], ['column', { gap: 8, minWidth: px(0) }])
  const m = find(root, 'message')
  assert.deepEqual([m.kind, m.style!.base], ['row', { minWidth: px(0), gap: 8, size: 14, lineHeight: 20 / 14 }])
  assert.deepEqual(m.children!.map((k) => k.id.split('.')[1]), ['avatarcol', 'body'])
  assert.deepEqual(find(root, 'body').style!.base, { width: 'fill', minWidth: px(0), gap: 10 })
})

test('the avatar is shadcn.avatar\'s fallback look: the same nodes and styles (ids renamed), without its badge, in a muted 32 px circle at the bottom of a column', () => {
  const root = inserted()
  const own = inserted('fallback', 'av1', 'shadcn.avatar')
  const mine = find(root, 'avatar')
  // the avatar's wrapper is unclipped there (its badge is whole); here the box clips, so the wrapper is the clipped circle holding the fallback
  assert.deepEqual(mine.style, { ...own.style, base: { ...own.style!.base, radius: 999, overflow: 'clip' } })
  assert.deepEqual(mine.children!.map((k) => k.id.split('.')[1]), ['fb'])
  assert.deepEqual(own.children!.map((k) => k.id.split('.')[1]), ['circle', 'badge'])
  assert.deepEqual(find(root, 'fb').style, own.children![0].children![0].style)
  assert.deepEqual(find(root, 'avatarbox').style!.base, { width: 'fit', minWidth: px(32), align: 'center', justify: 'center', overflow: 'clip', radius: 999, bg: c('muted') })
  assert.deepEqual(find(root, 'avatarcol').style!.base, { justify: 'end', minWidth: px(32) })
})

test('the bubble is shadcn.bubble\'s muted bubble: the same nodes with the muted variant; the bubbles look holds two of them in a column of 8 px', () => {
  const own = inserted('default', 'bu1', 'shadcn.bubble')
  const bubble = find(inserted(), 'bubble')
  const reference = nodes(own).find((x) => x.id === 'bu1.bubble')!
  assert.deepEqual(bubble.style!.base, reference.style!.base)
  const ownMuted = set(own, 'variant', 'muted')
  assert.deepEqual(find(inserted(), 'content').style, nodes(ownMuted).find((x) => x.id === 'bu1.content')!.style)
  const two = inserted('bubbles')
  assert.deepEqual(find(two, 'bubblegroup').children!.map((k) => k.id.split('.')[1]), ['bubble', 'bubble2'])
  assert.deepEqual(find(two, 'bubblegroup').style!.base, { gap: 8, minWidth: px(0) })
})

test('header and footer are hidden rows of 12 px sides, 12 px medium muted-foreground text over 16; header and footer shown in the header-footer look and the avatar hidden', () => {
  const root = inserted()
  for (const k of ['header', 'footer']) {
    assert.deepEqual(find(root, k).style!.base, { hidden: true, maxWidth: { n: 100, unit: '%' }, minWidth: px(0), align: 'center', padding: [0, 12, 0, 12] })
    assert.deepEqual(find(root, `${k}text`).style!.base, { size: 12, lineHeight: 16 / 12, weight: 500, color: c('muted-foreground') })
  }
  assert.equal(find(root, 'avatarcol').style!.base!.hidden, undefined)
  const hf = inserted('header-footer')
  assert.deepEqual([find(hf, 'header').style!.base!.hidden, find(hf, 'footer').style!.base!.hidden, find(hf, 'avatarcol').style!.base!.hidden], [undefined, undefined, true])
})

test('header, footer and avatar settings show and hide; the footer lifts the avatar 32 px and hiding it puts it back', () => {
  let root = set(inserted(), 'footer', 'show')
  assert.equal(find(root, 'footer').style!.base!.hidden, undefined)
  assert.deepEqual(find(root, 'avatarbox').style!.base!.move, { x: px(0), y: px(-32) })
  root = set(root, 'footer', '')
  assert.equal(find(root, 'footer').style!.base!.hidden, true)
  assert.equal(find(root, 'avatarbox').style!.base!.move, undefined)
  root = set(set(inserted(), 'header', 'show'), 'avatar', '')
  assert.equal(find(root, 'header').style!.base!.hidden, undefined)
  assert.equal(find(root, 'avatarcol').style!.base!.hidden, true)
  assert.equal(find(set(root, 'avatar', 'show'), 'avatarcol').style!.base!.hidden, undefined)
})

test('align end moves the avatar after the content (order 1) and pushes the bubble, header and footer to the end; start takes it all off', () => {
  const root = set(inserted(), 'align', 'end')
  assert.equal(find(root, 'avatarcol').style!.base!.order, 1)
  assert.equal(find(root, 'bubble').style!.base!.place, 'end')
  for (const k of ['header', 'footer']) assert.equal(find(root, k).style!.base!.place, 'end')
  assert.equal(find(root, 'footer').style!.base!.justify, 'end')
  const back = set(root, 'align', 'start')
  assert.deepEqual(back, inserted())
})

test('the variant setting restyles the bubbles; a ghost bubble takes the header and footer to no side padding and the others restore it', () => {
  for (const v of ['default', 'secondary', 'tinted', 'outline', 'destructive']) {
    const root = set(inserted('header-footer'), 'variant', v)
    assert.deepEqual(find(root, 'header').style!.base!.padding, [0, 12, 0, 12], v)
    assert.notEqual(find(root, 'content').style!.base!.bg, c('muted'), v)
  }
  const ghost = set(inserted('header-footer'), 'variant', 'ghost')
  for (const k of ['header', 'footer']) assert.deepEqual(find(ghost, k).style!.base!.padding, [0, 0, 0, 0])
  assert.deepEqual(find(ghost, 'bubble').style!.base!.maxWidth, { n: 100, unit: '%' })
  assert.deepEqual(set(ghost, 'variant', 'muted'), inserted('header-footer'))
})

test('the group look is two messages, each with its avatar, bubble and edges; initials reach both avatars, text the first bubble', () => {
  const g = inserted('group')
  assert.deepEqual(g.children!.map((k) => k.id.split('.')[1]), ['message', 'message2'])
  const root = set(set(g, 'initials', 'R'), 'text', 'Hi')
  assert.deepEqual([find(root, 'initials').props!.runs, find(root, 'initials2').props!.runs], [[{ text: 'R' }], [{ text: 'R' }]])
  assert.deepEqual(find(root, 'content').props!.runs, [{ text: 'Hi' }])
  assert.notDeepEqual(find(root, 'content2').props!.runs, [{ text: 'Hi' }])
  const end = set(g, 'align', 'end')
  assert.deepEqual([find(end, 'avatarcol').style!.base!.order, find(end, 'avatarcol2').style!.base!.order, find(end, 'bubble2').style!.base!.place], [1, 1, 'end'])
})

const LUCIDE = {
  a2: ['thumbs-up', 'M7 10v12 M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z', 'Like'],
  a3: ['thumbs-down', 'M17 14V2 M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z', 'Dislike'],
} as const

test('the actions look holds three buttons that are shadcn.button as ghost icon buttons (the text colour is the footer\'s), each with a label and link as settings', () => {
  let btn = inserted('default', 'bt1', 'shadcn.button')
  for (const [k, v] of [['variant', 'ghost'], ['size', 'icon']]) btn = set(btn, k, v)
  const root = inserted('actions')
  for (const id of ['a1', 'a2', 'a3']) {
    const b = find(root, id)
    assert.equal(b.kind, 'button')
    // shadcn's ghost button has no text colour of its own, so the footer's muted-foreground reaches it: the one path that differs from the block's style
    assert.deepEqual(b.style, { ...btn.style, base: { ...btn.style!.base, color: c('muted-foreground') } }, id)
  }
  // Copy is core's icon; Like and Dislike are shapes with an empty label
  assert.deepEqual(find(root, 'a1').props, { label: 'Copy', link: { page: '/' }, icon: 'copy', iconOnly: true })
  assert.deepEqual(find(root, 'a2').props, { label: '', link: { page: '/' } })
  assert.deepEqual(find(root, 'a3').props, { label: '', link: { page: '/' } })
  // the label setting writes the icon button's label or the shape's (the button's accessible name); the link setting the button's
  const edited = set(set(set(root, 'a1Label', 'Duplicate'), 'a2Label', 'Save'), 'a2Link', { page: '/saved' })
  assert.equal(find(edited, 'a1').props!.label, 'Duplicate')
  assert.equal(find(edited, 'a2s').props!.label, 'Save')
  assert.deepEqual(find(edited, 'a2').props, { label: '', link: { page: '/saved' } })
  assert.equal(find(root, 'footer').style!.base!.hidden, undefined)
})

test('message actions draw lucide thumbs-up and thumbs-down shapes (Retry, refresh-ccw, is not built)', () => {
  const root = inserted('actions')
  for (const [id, [icon, d, label]] of Object.entries(LUCIDE)) {
    const shape = find(root, `${id}s`)
    assert.equal(shape.kind, 'shape', icon)
    assert.deepEqual(shape.props, { geometry: { type: 'path', d, view: [24, 24] }, fill: 'none', stroke: { color: c('muted-foreground'), width: 2 }, label }, icon)
    // lucide's size-4 icon in the middle of the 36 px button
    assert.deepEqual(shape.style!.base, { width: px(16), height: px(16) }, icon)
    assert.deepEqual(shape.placement, { mode: 'behind', x: 10, y: 10 }, icon)
  }
})

test('the ui plug-in allows a tap target below 44 px on the three footer buttons (36 px, shadcn\'s own size)', () => {
  for (const part of ['a1', 'a2', 'a3']) assert.ok(ui.allow!.some((a) => a.rule === 'tap-target' && a.block === 'shadcn.message' && a.part === part), part)
})

test('every look, with every bubble variant, validates and compiles', () => {
  for (const [i, look] of LOOKS.entries()) {
    for (const v of ['muted', 'default', 'ghost', 'destructive']) {
      const root = set(inserted(look, `me${i}`), 'variant', v)
      assert.deepEqual(validateSite(siteWith(root), registry), [], `${look} ${v}`)
      const page = compilePage(siteWith(root), 'home', { registry })
      assert.ok(page.ok, page.ok ? '' : `${look} ${v} ${JSON.stringify(page.problems)}`)
    }
  }
})

const profile = { kinds: ['column', 'text', 'row', 'button', 'shape'], blocks: ['shadcn.message'], layout: 'desktop' as const, elements: 60, depth: 8 }
const op = (look: string, id: string) => ({ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.message', look, id }) as never
test('a surface inserts every look; without the button or the shape kind the actions look is refused with surface.kind, without the block with surface.block', () => {
  for (const [i, look] of LOOKS.entries()) {
    const r = createSurface({ registry, profile, look: LOOK })
    assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
    const a = r.surface.apply([op(look, `x${i}`)])
    assert.ok(a.ok, `${look}: ${JSON.stringify(!a.ok && a.problems)}`)
  }
  for (const kinds of [['column', 'text', 'row', 'shape'], ['column', 'text', 'row', 'button']]) {
    const narrow = createSurface({ registry, profile: { ...profile, kinds }, look: LOOK })
    assert.ok(narrow.ok)
    const n = narrow.surface.apply([op('actions', 'x1')])
    assert.ok(!n.ok && n.problems.every((p) => p.rule === 'surface.kind'), kinds.join())
  }
  const none = createSurface({ registry, profile: { ...profile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(none.ok)
  const m = none.surface.apply([op('default', 'x1')])
  assert.ok(!m.ok)
  assert.equal(m.problems[0].rule, 'surface.block')
})

test('the guide names the looks, the settings and the surface tier, within 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.message')!.guide!
  assert.ok(g.length <= 500 && /safe in a surface/i.test(g), g)
  for (const w of [...LOOKS, 'align', 'variant', 'avatar', 'initials', 'text', 'header', 'headerText', 'footer', 'footerText']) assert.ok(g.includes(w), w)
})
