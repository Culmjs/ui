import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { COLOURS } from '../src/tokens.ts'
import { styleOf } from '../src/blocks/button.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (id = 'bg1'): Node => {
  const r = insertBlock(registry, 'shadcn.button-group', 'default', id)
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
const find = (n: Node, id: string): Node | undefined => (n.id === id ? n : n.children?.map((c) => find(c, id)).find(Boolean))

test('the root is a named row with no gap and an empty slot, holding three buttons b1, b2, b3', () => {
  const root = inserted()
  assert.equal(root.kind, 'row')
  assert.equal(root.name, 'Button group')
  assert.deepEqual(root.slot, {})
  assert.equal(root.style?.base?.gap, 0)
  assert.deepEqual(root.children!.map((c) => [c.kind, c.id]), [['button', 'bg1.b1'], ['button', 'bg1.b2'], ['button', 'bg1.b3']])
})

// The buttons are shadcn.button's secondary variant (R6); a node cannot read the look's corners, so the ends carry the kit themes' 10 px.
test('each button is the kit button in its secondary colours; the ends are rounded on the outside only', () => {
  const kids = inserted().children!
  const radii = kids.map((c) => c.style!.base!.radius)
  assert.deepEqual(radii, [[10, 0, 0, 10], 0, [0, 10, 10, 0]])
  for (const c of kids) {
    const { radius, ...base } = c.style!.base!
    const { radius: _, ...secondary } = styleOf('secondary').base!
    assert.deepEqual(base, secondary)
    assert.deepEqual(c.style, { ...styleOf('secondary'), base: c.style!.base })
  }
})

// Core folds a row to a column at 600 px unless a phone layer sets a direction: the rounded ends would land on the wrong buttons.
test('the group stays one row on a phone', () => {
  assert.equal(inserted().style?.phone?.direction, 'row')
  const page = compilePage(siteWith(inserted()), 'home', { registry })
  assert.ok(page.ok)
  const phone = page.css.slice(page.css.indexOf('@media (max-width: 600px)'))
  assert.match(phone, /flex-direction:row/)
  assert.ok(!phone.includes('flex-direction:column'), phone)
})

// The ends do not follow the look: they are 10 px at corners 4 and 24 too, and the root has no radius of its own.
test('the end radius is 10 px whatever the look corners', () => {
  for (const corners of [4, 24]) {
    const site = emptySite('Ada', { ...LOOK, corners })
    site.pages[0].root.children = [inserted()]
    const page = compilePage(site, 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    assert.match(page.css, /border-radius:10px 0px 0px 10px/, String(corners))
    assert.match(page.css, /border-radius:0px 10px 10px 0px/, String(corners))
  }
  assert.equal(inserted().style?.base?.radius, undefined)
})

test('every colour is a core colour or a shadcn palette colour', () => {
  for (const c of inserted().children!)
    for (const v of [c.style!.base!.bg, c.style!.base!.color, c.style!.hover!.bg])
      assert.ok(COLOURS.includes(v as string) || /^shadcn-[a-z0-9-]+$/.test((v as { style: string }).style), JSON.stringify(v))
})

test('labels and links apply to their own button and read back; the links default to the home page', () => {
  let root = inserted()
  const before = readSettings(registry, root)
  for (const i of [1, 2, 3]) assert.deepEqual(before[`link${i}`], { page: '/' })
  for (const i of [1, 2, 3]) {
    root = set(root, `label${i}`, `Label ${i}`)
    root = set(root, `link${i}`, { url: `https://example.com/${i}` })
  }
  const s = readSettings(registry, root)
  for (const i of [1, 2, 3]) {
    assert.equal(s[`label${i}`], `Label ${i}`)
    assert.deepEqual(s[`link${i}`], { url: `https://example.com/${i}` })
    assert.equal(find(root, `bg1.b${i}`)!.props!.label, `Label ${i}`)
  }
})

test('the group validates on emptySite and every <a> it compiles has an href (no dead anchor)', () => {
  const site = siteWith(inserted())
  assert.deepEqual(validateSite(site, registry), [])
  const page = compilePage(site, 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  const anchors = page.html.match(/<a\b[^>]*>/g) ?? []
  assert.equal(anchors.length, 3)
  for (const a of anchors) assert.match(a, /href=/)
  assert.match(page.css, /border-radius:10px 0px 0px 10px/)
})

// A link setting takes an object: a bare string passes applySetting, then validateSite refuses it.
test('an object link validates, and a bare string link is refused by validateSite', () => {
  for (const link of [{ url: 'https://example.com' }, { page: '/' }, { email: 'a@b.co' }]) assert.deepEqual(validateSite(siteWith(set(inserted(), 'link1', link)), registry), [], JSON.stringify(link))
  const bare = applySetting(registry, inserted(), 'link1', 'https://example.com')
  assert.ok(bare.ok)
  assert.ok(validateSite(siteWith(bare.root), registry).length > 0)
})

const profile = { kinds: ['column', 'row', 'button'], blocks: ['shadcn.button-group'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = (id = 'bg1') => ({ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.button-group', look: 'default', id }) as never
const surfaceWith = (p: typeof profile) => {
  const r = createSurface({ registry, profile: p, look: LOOK })
  assert.ok(r.ok)
  return r.surface
}

test('a surface with row, button and shadcn.button-group in blocks inserts it', () => {
  const a = surfaceWith(profile).apply([op()])
  assert.ok(a.ok, JSON.stringify(!a.ok && a.problems))
})

test('a surface without the button kind refuses it with surface.kind; without shadcn.button-group in blocks, surface.block', () => {
  const noButton = surfaceWith({ ...profile, kinds: ['column', 'row'] }).apply([op()])
  assert.ok(!noButton.ok)
  assert.equal(noButton.problems[0].rule, 'surface.kind')
  const noBlock = surfaceWith({ ...profile, blocks: ['shadcn.button'] }).apply([op()])
  assert.ok(!noBlock.ok)
  assert.equal(noBlock.problems[0].rule, 'surface.block')
})

test('a surface refuses an action on a group button, which has a link: surface.buttonAction', () => {
  const s = surfaceWith(profile)
  assert.ok(s.apply([op()]).ok)
  const r = s.apply([{ op: 'setAction', tree: { page: 'home' }, id: 'bg1.b1', action: { name: 'x', description: 'y' } } as never])
  assert.ok(!r.ok)
  assert.equal(r.problems[0].rule, 'surface.buttonAction')
})

test('setAction on a group button is refused while its link is set, and succeeds after setProps {link: null}', () => {
  const s = surfaceWith(profile)
  assert.ok(s.apply([op()]).ok)
  const setAction = { op: 'setAction', tree: { page: 'home' }, id: 'bg1.b2', action: { name: 'week', description: 'Show the week' } } as never
  const refused = s.apply([setAction])
  assert.ok(!refused.ok)
  assert.equal(refused.problems[0].rule, 'surface.buttonAction')
  const clear = s.apply([{ op: 'setProps', tree: { page: 'home' }, id: 'bg1.b2', props: { link: null } } as never])
  assert.ok(clear.ok, JSON.stringify(!clear.ok && clear.problems))
  const done = s.apply([setAction])
  assert.ok(done.ok, JSON.stringify(!done.ok && done.problems))
})

test('the guide names the tier, the kinds, the settings and the link forms, and fits 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.button-group')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/safe in a surface/i.test(g), 'tier')
  assert.ok(/row and button kinds/.test(g), 'kinds')
  assert.ok(/label1\.\.3/.test(g) && /link1\.\.3/.test(g), 'settings')
  assert.ok(/\{url\}, \{page\} or \{email\}/.test(g) && /bare string/.test(g), 'link forms')
  assert.ok(/clear its link with setProps \{link: null\}/.test(g) && /surface\.buttonAction/.test(g), 'a surface action needs the link cleared')
})
