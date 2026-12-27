import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { TRANSPARENT, c } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (look: string, id = 'it1'): Node => {
  const r = insertBlock(registry, 'shadcn.item', look, id)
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
const words = (n: Node) => (n.props?.runs as { text: string }[])[0].text

test('the item is a wrapping row: 16 px gap and padding, an 8 px radius, a transparent 1 px border, 14 px text; media, content and actions', () => {
  const root = inserted('icon')
  assert.deepEqual([root.kind, root.name, root.slot], ['row', 'Item', {}])
  assert.deepEqual(root.style!.base, { position: 'relative', wrap: true, align: 'center', gap: 16, padding: 16, radius: 8, border: { width: 1, color: TRANSPARENT }, size: 14, lineHeight: 20 / 14, transition: { what: 'colour', ms: 100, ease: 'smooth' } })
  assert.deepEqual(root.style!.phone, { direction: 'row' })
  assert.deepEqual(root.children!.map((n) => n.id), ['it1.header', 'it1.media', 'it1.content', 'it1.actions', 'it1.footer', 'it1.cover'])
})

test('the media is 2 px down and self-start (it has a description); default is a bare 20 px icon, icon a 32 px bordered muted square with a 16 px icon, image a 40 px clipped square', () => {
  const d = find(inserted('default'), 'it1.media')
  assert.deepEqual(d.slot, { align: 'start' })
  assert.deepEqual(d.style!.base, { move: { x: px(0), y: px(2) }, gap: 8, justify: 'center', align: 'center' })
  assert.deepEqual(find(d, 'it1.icon').style!.base, { size: 20 })
  const i = find(inserted('icon'), 'it1.media')
  assert.deepEqual(i.style!.base, { move: { x: px(0), y: px(2) }, width: px(32), minWidth: px(32), height: px(32), radius: 6, border: { width: 1, color: c('border') }, bg: c('muted'), justify: 'center', align: 'center' })
  assert.deepEqual(find(i, 'it1.icon').style!.base, { size: 16 })
  const m = find(inserted('image'), 'it1.media')
  assert.deepEqual([m.kind, m.style!.base!.radius, m.style!.base!.overflow, m.style!.base!.width], ['box', 6, 'clip', px(40)])
  assert.deepEqual(find(m, 'it1.image').style!.base, { width: 'fill', height: 'fill', fit: 'cover' })
})

test('the content grows and stacks a 14 px medium title and a 2-line balanced muted description', () => {
  const content = find(inserted('icon'), 'it1.content')
  assert.deepEqual([content.slot, content.style!.base], [{ grow: 1 }, { gap: 4 }])
  assert.deepEqual(find(content, 'it1.title').style!.base, { size: 14, lineHeight: 1.375, weight: 500 })
  assert.deepEqual(find(content, 'it1.description').style!.base, { size: 14, lineHeight: 1.5, color: c('muted-foreground'), clampLines: 2, balance: true, minWidth: { n: 0, unit: 'px' } })
})

// R6: the action is shadcn.button's default, cloned.
test('the action is a clone of the shadcn.button default style, linked to the home page, and not the same object', () => {
  const btn = insertBlock(registry, 'shadcn.button', 'default', 'b1')
  assert.ok(btn.ok)
  const action = find(inserted('icon'), 'it1.action')
  assert.deepEqual(action.style, btn.root.style)
  assert.notEqual(action.style, btn.root.style)
  assert.deepEqual(action.props, { label: 'Open', link: { page: '/' } })
})

test('variant writes the border and fill (default transparent, outline border, muted muted/50) and reads back; the default reads default', () => {
  let root = inserted('icon')
  assert.equal(readSettings(registry, root).variant, 'default')
  assert.equal(isAsInserted(registry, root), true)
  root = set(root, 'variant', 'outline')
  assert.deepEqual([root.style!.base!.border, root.style!.base!.bg], [{ width: 1, color: c('border') }, undefined])
  assert.equal(readSettings(registry, root).variant, 'outline')
  root = set(root, 'variant', 'muted')
  assert.deepEqual([root.style!.base!.border, root.style!.base!.bg], [{ width: 1, color: TRANSPARENT }, c('muted-50')])
  assert.equal(readSettings(registry, root).variant, 'muted')
  root = set(root, 'variant', 'default')
  assert.equal(root.style!.base!.bg, undefined)
  assert.equal(isAsInserted(registry, root), true)
  assert.equal(applySetting(registry, root, 'variant', 'nope').ok, false)
})

test('size writes gap and padding: default 16 / 16, sm 10 / 12 16 and reads back', () => {
  let root = set(inserted('icon'), 'size', 'sm')
  assert.deepEqual([root.style!.base!.gap, root.style!.base!.padding], [10, [12, 16, 12, 16]])
  assert.equal(readSettings(registry, root).size, 'sm')
  root = set(root, 'size', 'default')
  assert.deepEqual([root.style!.base!.gap, root.style!.base!.padding], [16, 16])
  assert.deepEqual(validateSite(siteWith(set(root, 'size', 'sm')), registry), [])
})

test('title, description, icon, src, alt, actionLabel and actionLink write their nodes; showAction hides the actions row', () => {
  let root = set(set(set(inserted('icon'), 'title', 'Billing'), 'description', 'Seats'), 'icon', 'search')
  root = set(set(root, 'actionLabel', 'Go'), 'actionLink', { url: 'https://example.com' })
  const s = readSettings(registry, root)
  assert.deepEqual([s.title, s.description, s.icon, s.actionLabel, s.actionLink], ['Billing', 'Seats', 'search', 'Go', { url: 'https://example.com' }])
  assert.equal(words(find(root, 'it1.title')), 'Billing')
  assert.equal(find(set(root, 'showAction', ''), 'it1.actions').style!.base!.hidden, true)
  let img = set(set(inserted('image'), 'src', 'https://example.com/a.jpg'), 'alt', 'Ada')
  assert.deepEqual([find(img, 'it1.image').props!.src, find(img, 'it1.image').props!.alt], ['https://example.com/a.jpg', 'Ada'])
  img = set(img, 'src', '')
  assert.equal(find(img, 'it1.image').props!.src, undefined)
  // the icon setting has no node in the image look and is skipped
  assert.deepEqual(set(inserted('image'), 'icon', 'search'), inserted('image'))
})

test('the cover is a hidden transparent link over the item\'s border box with the focus ring; linked shows it and gives the item the hover fill, none undoes both', () => {
  const root = inserted('icon')
  const cover = find(root, 'it1.cover')
  assert.equal(cover.kind, 'button')
  // the icon puts the label in a visually hidden span: culm check reads no text of colour alpha 0 (core compile/elementsText.ts:339-345)
  assert.deepEqual(cover.props, { label: 'Open', link: { page: '/' }, icon: 'chevron-right', iconOnly: true })
  assert.deepEqual(cover.style!.base, { hidden: true, position: 'absolute', inset: { top: px(-1), right: px(-1), bottom: px(-1), left: px(-1) }, radius: 8, border: { width: 1, color: TRANSPARENT }, color: TRANSPARENT })
  assert.deepEqual(cover.style!.focus, { borderColor: c('ring'), outline: 'none', shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: c('ring-50') }] })
  assert.equal(root.style!.hover, undefined)
  assert.equal(readSettings(registry, root).linked, 'none')
  const on = set(root, 'linked', 'link')
  assert.equal(find(on, 'it1.cover').style!.base!.hidden, undefined)
  assert.deepEqual(on.style!.hover, { bg: c('accent-50') })
  assert.equal(readSettings(registry, on).linked, 'link')
  // the action sits under the cover and Tab would still reach it: linked hides it for real, none brings it back
  assert.equal(find(root, 'it1.actions').style!.base!.hidden, undefined)
  assert.equal(find(on, 'it1.actions').style!.base!.hidden, true)
  const off = set(on, 'linked', 'none')
  assert.equal(find(off, 'it1.cover').style!.base!.hidden, true)
  assert.equal(find(off, 'it1.actions').style!.base!.hidden, undefined)
  assert.equal(isAsInserted(registry, off), true)
  const done = set(set(on, 'linkTo', { url: 'https://example.com' }), 'linkLabel', 'Billing')
  assert.deepEqual(find(done, 'it1.cover').props, { label: 'Billing', link: { url: 'https://example.com' }, icon: 'chevron-right', iconOnly: true })
  assert.deepEqual(readSettings(registry, done).linkTo, { url: 'https://example.com' })
  assert.deepEqual(validateSite(siteWith(done), registry), [])
  const page = compilePage(siteWith(done), 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  // the hidden cover is display:none: the link draws nothing and takes no focus until linked
  assert.match(page.html, /href="https:\/\/example.com"/)
})

test('the looks validate, compile and hold only palette colours', () => {
  for (const look of ['default', 'icon', 'image']) {
    const root = inserted(look)
    assert.deepEqual(validateSite(siteWith(root), registry), [], look)
    const page = compilePage(siteWith(root), 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    assert.ok(!JSON.stringify(root).replaceAll(TRANSPARENT, '').includes('#'), look)
  }
})

const profile = { kinds: ['row', 'column', 'icon', 'text', 'button', 'box', 'image'], blocks: ['shadcn.item'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = (look: string) => ({ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.item', look, id: 'it1' }) as never

test('a surface inserts every look; without the box and image kinds the image look is refused with surface.kind, without the block with surface.block', () => {
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  for (const [i, look] of ['default', 'icon', 'image'].entries()) {
    const r = createSurface({ registry, profile, look: LOOK })
    assert.ok(r.ok)
    const a = r.surface.apply([{ ...(op(look) as object), id: `x${i}` } as never])
    assert.ok(a.ok, JSON.stringify(!a.ok && a.problems))
  }
  const narrow = createSurface({ registry, profile: { ...profile, kinds: ['row', 'column', 'icon', 'text', 'button'] }, look: LOOK })
  assert.ok(narrow.ok)
  const n = narrow.surface.apply([op('image')])
  assert.ok(!n.ok && n.problems.every((p) => p.rule === 'surface.kind'))
  const none = createSurface({ registry, profile: { ...profile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(none.ok)
  const m = none.surface.apply([op('icon')])
  assert.ok(!m.ok)
  assert.equal(m.problems[0].rule, 'surface.block')
})

test('the guide names the tier, the kinds, the looks, the settings and the link form, within 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.item')!.guide!
  assert.ok(g.length <= 500 && /safe in a surface/i.test(g), g)
  for (const w of ['default', 'icon', 'image', 'variant', 'size', 'title', 'description', 'actionLabel', 'actionLink', 'showAction', 'linked', 'linkTo']) assert.ok(g.includes(w), w)
})

test('the header and footer are hidden full-width rows; showHeader, showFooter and their texts write them; descriptionShown hide drops the media move, its start alignment and the description', () => {
  const root = inserted('icon')
  const h = find(root, 'it1.header')
  assert.deepEqual([h.kind, h.slot, h.style!.base], ['row', { basis: { n: 100, unit: '%' } }, { hidden: true, gap: 8, align: 'center', justify: 'between' }])
  const shown = set(set(set(root, 'showHeader', 'show'), 'showFooter', 'show'), 'headerEnd', 'Done')
  assert.equal((find(shown, 'it1.header').style!.base as Record<string, unknown>).hidden, undefined)
  assert.equal((find(shown, 'it1.footer').style!.base as Record<string, unknown>).hidden, undefined)
  assert.equal(words(find(shown, 'it1.headerend')), 'Done')
  const bare = set(root, 'descriptionShown', 'hide')
  const m = find(bare, 'it1.media')
  assert.deepEqual([m.slot, (m.style!.base as Record<string, unknown>).move], [{}, undefined])
  assert.equal(readSettings(registry, bare).descriptionShown, 'hide')
  assert.equal((find(bare, 'it1.description').style!.base as Record<string, unknown>).hidden, true)
  assert.equal(readSettings(registry, set(bare, 'descriptionShown', 'show')).descriptionShown, 'show')
})

// shadcn's item says `transition-colors duration-100`, not Tailwind's 150 ms default.
test("the item transitions its colours over 100 ms (transition-colors duration-100), in every look, variant and size, and linked", () => {
  const want = { what: 'colour', ms: 100, ease: 'smooth' }
  for (const look of ['default', 'icon', 'image']) assert.deepEqual(inserted(look).style?.base?.transition, want, look)
  let root = inserted('default')
  for (const [k, v] of [['variant', 'outline'], ['variant', 'muted'], ['size', 'sm'], ['linked', 'link']]) {
    root = set(root, k, v)
    assert.deepEqual(root.style?.base?.transition, want, `${k} ${v}`)
  }
})
