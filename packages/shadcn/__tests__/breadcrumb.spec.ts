import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { COLOURS } from '../src/tokens.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const ID = 'shadcn.breadcrumb'
const LOOKS = ['default', 'ellipsis']
const inserted = (look = 'default', id = 'bc1'): Node => {
  const r = insertBlock(registry, ID, look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const nodes = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(nodes)]
const find = (n: Node, id: string) => nodes(n).find((x) => x.id === `bc1.${id}`)!
const siteWith = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [n]
  return site
}
const px = (n: number) => ({ n, unit: 'px' })

test('the block has two looks, default and ellipsis', () => {
  assert.deepEqual(registry.block(ID)!.looks.map((l) => l.id), LOOKS)
})

// shadcn: nav > ol > li. Core's list is a ul; a row inside a list is an li.
test('the root is a nav row holding one list of li rows; the list is a wrapping row with no marker, in muted-foreground at 14 over 20', () => {
  for (const look of LOOKS) {
    const r = inserted(look)
    assert.deepEqual([r.kind, r.props?.as, r.children!.length], ['row', 'nav', 1], look)
    const list = r.children![0]
    assert.deepEqual([list.kind, list.props?.marker], ['list', 'none'])
    assert.deepEqual([list.style!.base!.direction, list.style!.base!.wrap, list.style!.base!.align], ['row', true, 'center'])
    assert.deepEqual([list.style!.base!.color, list.style!.base!.size, list.style!.base!.lineHeight], [{ style: 'shadcn-muted-foreground' }, 14, 20 / 14])
    for (const k of list.children!) assert.equal(k.kind, 'row', look)
  }
})

test('the default trail is link, chevron, link, chevron, page; the ellipsis trail puts a 36 px ellipsis between the first two crumbs', () => {
  const part = (look: string) => inserted(look).children![0].children!.map((li) => li.children![0].kind + ':' + (li.children![0].props?.name ?? li.children![0].props?.label ?? ''))
  assert.deepEqual(part('default'), ['button:Home', 'icon:chevron-right', 'button:Components', 'icon:chevron-right', 'text:'])
  assert.deepEqual(part('ellipsis'), ['button:Home', 'icon:chevron-right', 'row:', 'icon:chevron-right', 'button:Components', 'icon:chevron-right', 'text:'])
  const e = find(inserted('ellipsis'), 'eli').style!.base!
  assert.deepEqual([e.width, e.minWidth, e.height, e.justify, e.align], [px(36), px(36), px(36), 'center', 'center'])
})

test('the gap is 10 px (sm:gap-2.5) and 6 px on a phone (gap-1.5); an item keeps 6 px between its parts', () => {
  for (const look of LOOKS) {
    const list = inserted(look).children![0]
    assert.equal(list.style!.base!.gap, 10)
    assert.equal(list.style!.phone!.gap, 6)
    for (const li of list.children!) assert.equal(li.style!.base!.gap, 6)
  }
  const page = compilePage(siteWith(inserted()), 'home', { registry })
  assert.ok(page.ok)
  const phone = page.css.slice(page.css.indexOf('@media (max-width: 600px)'))
  assert.match(phone, /gap:6px/)
})

test('a link is a button (an <a>) in muted-foreground that turns foreground on hover; its link defaults to the home page', () => {
  for (const look of LOOKS)
    for (const n of nodes(inserted(look)).filter((x) => x.kind === 'button')) {
      assert.equal(n.style!.base!.color && (n.style!.base!.color as { style: string }).style, 'shadcn-muted-foreground')
      assert.deepEqual(n.style!.hover, { color: { style: 'shadcn-foreground' } })
      assert.deepEqual(n.props!.link, { page: '/' })
      assert.deepEqual([n.style!.base!.size, n.style!.base!.lineHeight], [14, 20 / 14])
    }
})

test('the page is the open one: aria-current, foreground, weight 400 and not underlined (core underlines [aria-current=page])', () => {
  const pg = find(inserted(), 'pga')
  assert.deepEqual([pg.kind, pg.props!.current, pg.style!.base!.weight, pg.style!.base!.underline], ['text', true, 400, false])
  assert.equal((pg.style!.base!.color as { style: string }).style, 'shadcn-foreground')
  const page = compilePage(siteWith(inserted()), 'home', { registry })
  assert.ok(page.ok)
  assert.match(page.html, /<span class="[^"]*" aria-current="page">Breadcrumb<\/span>/)
  assert.match(page.css, /\.c\d+\{[^}]*font-weight:400[^}]*text-decoration:none\}/)
})

test('a separator is a 14 px chevron-right in an item; the ellipsis is three dots of radius 1 in a 16 px shape, stroke 2 in muted-foreground', () => {
  for (const look of LOOKS) for (const n of nodes(inserted(look)).filter((x) => x.kind === 'icon')) assert.deepEqual([n.props!.name, n.style!.base!.size], ['chevron-right', 14])
  const dots = find(inserted('ellipsis'), 'dots')
  assert.deepEqual([dots.style!.base!.width, dots.style!.base!.height], [px(16), px(16)])
  assert.deepEqual((dots.props!.stroke as { width: number; color: unknown }), { color: { style: 'shadcn-muted-foreground' }, width: 2 })
  assert.equal(((dots.props!.geometry as { d: string }).d.match(/a1 1/g) ?? []).length, 3)
})

test('labels, links, the page and the separator icon apply to their own part and read back', () => {
  let root = inserted('ellipsis')
  for (const [k, v] of [['label1', 'Start'], ['label2', 'Docs'], ['page', 'This page'], ['separator', 'minus'], ['link1', { url: 'https://example.com/a' }], ['link2', { page: '/docs' }]] as const) root = set(root, k, v as never)
  assert.equal(find(root, 'l1a').props!.label, 'Start')
  assert.equal(find(root, 'l2a').props!.label, 'Docs')
  assert.deepEqual(find(root, 'pga').props!.runs, [{ text: 'This page' }])
  assert.deepEqual(['s1i', 's2i', 's3i'].map((id) => find(root, id).props!.name), ['minus', 'minus', 'minus'])
  const s = readSettings(registry, root)
  assert.deepEqual([s.label1, s.label2, s.link1, s.link2, s.separator], ['Start', 'Docs', { url: 'https://example.com/a' }, { page: '/docs' }, 'minus'])
  // the default trail has two separators: the third is skipped
  const d = set(inserted('default'), 'separator', 'minus')
  assert.deepEqual(nodes(d).filter((x) => x.kind === 'icon').map((x) => x.props!.name), ['minus', 'minus'])
})

test('every colour is a shadcn palette colour', () => {
  for (const look of LOOKS)
    for (const n of nodes(inserted(look)))
      for (const layer of Object.values(n.style ?? {}))
        for (const [k, v] of Object.entries(layer as Record<string, unknown>))
          if (['bg', 'color'].includes(k)) assert.ok(COLOURS.includes(v as string) || /^shadcn-[a-z0-9-]+$/.test((v as { style: string }).style), `${look} ${n.id} ${k}`)
})

test('both looks validate on emptySite and compile to a nav, a list, items and links that each have an href', () => {
  for (const look of LOOKS) {
    const site = siteWith(inserted(look))
    assert.deepEqual(validateSite(site, registry), [], look)
    const page = compilePage(site, 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    assert.match(page.html, /<nav [^>]*><ul /)
    assert.equal((page.html.match(/<li /g) ?? []).length, look === 'default' ? 5 : 7)
    const anchors = page.html.match(/<a\b[^>]*>/g) ?? []
    assert.equal(anchors.length, 2, look)
    for (const a of anchors) assert.match(a, /href=/)
  }
})

// The links are 20 px tall: shadcn's own size, under the 24 px floor core lets an allow cover (gap tap-floor, SOURCE.md), so the plug-in has no entry for them and `culm check` reports them.
const TAP_FLOOR_GAP = ['l1a', 'l2a']
test('the links of both looks are 20 px tall buttons and have no allow (gap tap-floor)', () => {
  const parts = new Set(LOOKS.flatMap((look) => nodes(inserted(look)).filter((n) => n.kind === 'button').map((n) => n.id.replace('bc1.', ''))))
  assert.deepEqual([...parts].sort(), TAP_FLOOR_GAP)
  assert.deepEqual(ui.allow!.filter((a) => a.block === ID), [])
})

const profile = { kinds: ['column', 'row', 'list', 'button', 'icon', 'text', 'shape'], blocks: [ID], layout: 'desktop' as const, elements: 40, depth: 8 }
const surfaceWith = (p: typeof profile) => {
  const r = createSurface({ registry, profile: p, look: LOOK })
  assert.ok(r.ok)
  return r.surface
}
const op = (look: string) => ({ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: ID, look, id: 'bc1' }) as never

test('a surface with the kinds and shadcn.breadcrumb in blocks inserts both looks; without the list kind or the block it refuses', () => {
  for (const look of LOOKS) {
    const a = surfaceWith(profile).apply([op(look)])
    assert.ok(a.ok, `${look}: ${JSON.stringify(!a.ok && a.problems)}`)
  }
  const noList = surfaceWith({ ...profile, kinds: profile.kinds.filter((k) => k !== 'list') }).apply([op('default')])
  assert.ok(!noList.ok)
  assert.equal(noList.problems[0].rule, 'surface.kind')
  const noBlock = surfaceWith({ ...profile, blocks: ['shadcn.button'] }).apply([op('default')])
  assert.ok(!noBlock.ok)
  assert.equal(noBlock.problems[0].rule, 'surface.block')
})

test('the ellipsis is a shape: without the shape kind the ellipsis look is refused and the default look is not', () => {
  const kinds = profile.kinds.filter((k) => k !== 'shape')
  assert.equal(surfaceWith({ ...profile, kinds }).apply([op('ellipsis')]).ok, false)
  assert.equal(surfaceWith({ ...profile, kinds }).apply([op('default')]).ok, true)
})

test('the guide names the tier, the kinds, the looks, the settings and the link forms, and fits 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === ID)!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/safe in a surface/i.test(g), 'tier')
  assert.ok(/row, list, button, icon and text kinds \(shape for the ellipsis\)/.test(g), 'kinds')
  for (const w of [...LOOKS, 'label1', 'label2', 'link1', 'link2', 'page', 'separator']) assert.ok(g.includes(w), w)
  assert.ok(/\{url\}, \{page\} or \{email\}/.test(g), 'link forms')
})

test('each link transitions its colours over 150 ms (transition-colors); the open page, which never hovers, has none', () => {
  for (const look of ['default', 'ellipsis'])
    for (const id of ['l1a', 'l2a']) assert.deepEqual(find(inserted(look), id).style?.base?.transition, { what: 'colour', ms: 150, ease: 'smooth' }, `${look} ${id}`)
  assert.equal(find(inserted(), 'pga').style?.base?.transition, undefined)
})
