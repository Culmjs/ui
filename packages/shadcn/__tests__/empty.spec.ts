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

const inserted = (look: string, id = 'em1'): Node => {
  const r = insertBlock(registry, 'shadcn.empty', look, id)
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

test('the empty is a centred column of 48 px padding (24 px on a phone), gap 24, balanced text, that fills its parent', () => {
  const root = inserted('default')
  assert.deepEqual([root.kind, root.name, root.slot], ['column', 'Empty', {}])
  assert.deepEqual(root.style!.base, { width: 'fill', height: 'fill', padding: 48, gap: 24, radius: 10, align: 'center', justify: 'center', textAlign: 'center', balance: true })
  assert.deepEqual(root.style!.phone, { padding: 24 })
  assert.deepEqual(root.children!.map((n) => n.id), ['em1.header', 'em1.content'])
})

test('the header is at most 384 px (max-w-sm) with a media, an 18 px medium title (tracking-tight) and a 14 px relaxed muted description', () => {
  const header = find(inserted('default'), 'em1.header')
  assert.deepEqual(header.style!.base, { maxWidth: px(384), gap: 8, align: 'center', textAlign: 'center' })
  assert.deepEqual(header.children!.map((n) => n.id), ['em1.media', 'em1.title', 'em1.description'])
  assert.deepEqual(find(header, 'em1.title').style!.base, { size: 18, lineHeight: 28 / 18, weight: 500, letterSpacing: -0.025 })
  assert.deepEqual(find(header, 'em1.description').style!.base, { size: 14, lineHeight: 1.625, color: c('muted-foreground'), balance: true })
})

test('the default media is the bare 24 px icon with mb-2; the icon media is a 40 px muted rounded square in foreground', () => {
  const d = find(inserted('default'), 'em1.media')
  assert.deepEqual(d.style!.base, { margin: [0, 0, 8, 0], justify: 'center', align: 'center' })
  assert.deepEqual(find(d, 'em1.icon').style!.base, { size: 24 })
  const i = find(inserted('icon'), 'em1.media')
  assert.deepEqual(i.style!.base, { margin: [0, 0, 8, 0], justify: 'center', align: 'center', width: px(40), minWidth: px(40), height: px(40), radius: 10, bg: c('muted'), color: c('foreground') })
  assert.deepEqual(i.style!.phone, { direction: 'row' })
})

// R6: the action is shadcn.button's default, cloned.
test('the action is a clone of the shadcn.button default style, linked to the home page, and not the same object', () => {
  const btn = insertBlock(registry, 'shadcn.button', 'default', 'b1')
  assert.ok(btn.ok)
  for (const look of ['default', 'icon']) {
    const root = inserted(look)
    const action = find(root, 'em1.action')
    assert.deepEqual(action.style, btn.root.style)
    assert.deepEqual(action.props, { label: 'Send message', link: { page: '/' } })
    assert.notEqual(action.style, btn.root.style)
    assert.deepEqual(find(root, 'em1.content').style!.base, { width: 'fill', maxWidth: px(384), gap: 16, align: 'center', size: 14, lineHeight: 20 / 14, balance: true })
  }
})

test('actionLabel, actionLink, title, description and icon write their nodes and read back; showAction hides the content', () => {
  let root = inserted('icon')
  assert.deepEqual(readSettings(registry, root).actionLink, { page: '/' })
  root = set(set(set(root, 'actionLabel', 'Start'), 'actionLink', { url: 'https://example.com' }), 'title', 'Nothing yet')
  root = set(set(root, 'description', 'Add one.'), 'icon', 'search')
  const s = readSettings(registry, root)
  assert.deepEqual([s.actionLabel, s.actionLink, s.title, s.description, s.icon], ['Start', { url: 'https://example.com' }, 'Nothing yet', 'Add one.', 'search'])
  assert.equal(words(find(root, 'em1.title')), 'Nothing yet')
  assert.deepEqual(validateSite(siteWith(root), registry), [])
  assert.equal(find(set(root, 'showAction', ''), 'em1.content').style!.base!.hidden, true)
  assert.equal(isAsInserted(registry, set(inserted('icon'), 'showAction', '')), true)
})

test('both looks validate, compile and hold only palette colours', () => {
  for (const look of ['default', 'icon']) {
    const root = inserted(look)
    assert.deepEqual(validateSite(siteWith(root), registry), [], look)
    const page = compilePage(siteWith(root), 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    assert.ok(!JSON.stringify(root).includes('#'), look)
  }
})

const profile = { kinds: ['column', 'row', 'icon', 'text', 'button'], blocks: ['shadcn.empty'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = { op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.empty', look: 'icon', id: 'em1' } as never

test('a surface inserts it and refuses it without the button kind or the block', () => {
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  const r = made.surface.apply([op])
  assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
  const narrow = createSurface({ registry, profile: { ...profile, kinds: ['column', 'row', 'icon', 'text'] }, look: LOOK })
  assert.ok(narrow.ok)
  const n = narrow.surface.apply([op])
  assert.ok(!n.ok && n.problems.some((p) => p.rule === 'surface.kind'))
  const none = createSurface({ registry, profile: { ...profile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(none.ok)
  const m = none.surface.apply([op])
  assert.ok(!m.ok)
  assert.equal(m.problems[0].rule, 'surface.block')
})

test('the guide names the tier, the kinds, the looks, the settings and the link clearing, within 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.empty')!.guide!
  assert.ok(g.length <= 500 && /safe in a surface/i.test(g), g)
  for (const w of ['default', 'icon', 'title', 'description', 'actionLabel', 'actionLink', 'showAction', 'setProps {link: null}']) assert.ok(g.includes(w), w)
})
