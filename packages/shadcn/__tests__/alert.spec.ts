import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { c, DESTRUCTIVE_TINT } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (id = 'al1', look = 'default'): Node => {
  const r = insertBlock(registry, 'shadcn.alert', look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const flat = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(flat)]
const part = (n: Node, id: string) => flat(n).find((x) => x.id.endsWith(`.${id}`))!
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
  assert.deepEqual([title.kind, title.props?.level, title.style?.base?.weight], ['text', 'p', 500])
  assert.deepEqual([body.kind, body.props?.level], ['text', 'p'])
})

test('the alert validates and compiles to an <aside>', () => {
  const site = siteWith(inserted())
  assert.deepEqual(validateSite(site, registry), [])
  const page = compilePage(site, 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  assert.match(page.html, /<aside class="c\d+">/)
})

test('title and description apply and read back', () => {
  const root = set(set(inserted(), 'title', 'Heads up'), 'description', 'Something happened.')
  const s = readSettings(registry, root)
  assert.equal(s.title, 'Heads up')
  assert.equal(s.description, 'Something happened.')
})

test('default is shadcn card colours with a 10 px rounded 1 px border, muted description, and padding 12 16', () => {
  const root = set(inserted(), 'variant', 'default')
  const b = root.style!.base!
  assert.deepEqual([b.bg, b.color, b.radius, b.padding], [c('card'), c('card-foreground'), 10, [12, 16, 12, 16]])
  assert.deepEqual(b.border, { width: 1, color: c('border') })
  assert.deepEqual(part(root, 'body').style!.base!.color, c('muted-foreground'))
  assert.equal(readSettings(registry, root).variant, 'default')
  assert.equal(readSettings(registry, inserted()).variant, 'default')
})

test('destructive is destructive text on the card, with the description at destructive/90 and its dark value in the dark layer', () => {
  const root = set(inserted(), 'variant', 'destructive')
  assert.deepEqual([root.style?.base?.bg, root.style?.base?.color], [c('card'), c('destructive')])
  const body = part(root, 'body')
  assert.equal(body.style?.base?.color, DESTRUCTIVE_TINT[90].light)
  assert.equal(body.style?.dark?.color, DESTRUCTIVE_TINT[90].dark)
  assert.equal(readSettings(registry, root).variant, 'destructive')
})

test('going destructive to default restores the tree as inserted', () => {
  for (const look of ['default', 'with-icon']) {
    const back = set(set(inserted('al1', look), 'variant', 'destructive'), 'variant', 'default')
    assert.deepEqual(back, inserted('al1', look), look)
  }
})

test('with-icon holds a 16 px alert-circle icon beside the text column, set by the icon setting; the default look skips it', () => {
  const root = inserted('al1', 'with-icon')
  const icon = flat(root).find((n) => n.kind === 'icon')!
  assert.deepEqual([icon.props?.name, icon.style?.base?.size, icon.style?.base?.width], ['alert-circle', 16, { n: 16, unit: 'px' }])
  assert.equal(flat(set(root, 'icon', 'info')).find((n) => n.kind === 'icon')!.props?.name, 'info')
  assert.equal(root.props?.as, 'aside')
  assert.deepEqual(set(inserted(), 'icon', 'info'), inserted())
})

test('both looks and both variants validate', () => {
  for (const look of ['default', 'with-icon'])
    for (const v of ['default', 'destructive']) assert.deepEqual(validateSite(siteWith(set(inserted('al1', look), 'variant', v)), registry), [], `${look} ${v}`)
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

test('with-icon needs the row and icon kinds too: without them the surface refuses it with surface.kind', () => {
  const wide = createSurface({ registry, profile: { ...surfaceProfile, kinds: ['column', 'text', 'row', 'icon'] }, look: LOOK })
  assert.ok(wide.ok)
  const iconOp = { ...(op as object), look: 'with-icon' } as never
  const r = wide.surface.apply([iconOp])
  assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
  const narrow = createSurface({ registry, profile: surfaceProfile, look: LOOK })
  assert.ok(narrow.ok)
  const n = narrow.surface.apply([iconOp])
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
