import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { styleOf } from '../src/blocks/button.ts'
import { TRANSPARENT } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const ID = 'shadcn.pagination'
const LOOKS = ['default', 'numbers']
const inserted = (look = 'default', id = 'pg1'): Node => {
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
const find = (n: Node, id: string) => nodes(n).find((x) => x.id === `pg1.${id}`)!
const siteWith = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [n]
  return site
}
const px = (n: number) => ({ n, unit: 'px' })
const kit = (variant: string, size: string) => {
  const r = insertBlock(registry, 'shadcn.button', 'default', 'kb')
  assert.ok(r.ok)
  const s = applySetting(registry, r.root, 'size', size)
  assert.ok(s.ok)
  const v = applySetting(registry, s.root, 'variant', variant)
  assert.ok(v.ok)
  return v.root.style!
}
// the 14 px label of text-sm: an icon size's own 16 px is the size of its svg
const withoutText = (s: NonNullable<Node['style']>) => {
  const { size, lineHeight, ...base } = s.base!
  return { ...s, base }
}

test('the block has two looks, default and numbers', () => {
  assert.deepEqual(registry.block(ID)!.looks.map((l) => l.id), LOOKS)
})

// shadcn: nav > ul > li. Core's list is a ul; a row inside a list is an li.
test('the root is a nav row holding one list of li rows; the list is a row of gap 4 (gap-1) centred in a full-width nav', () => {
  for (const look of LOOKS) {
    const r = inserted(look)
    assert.deepEqual([r.kind, r.props?.as, r.children!.length], ['row', 'nav', 1], look)
    assert.deepEqual([r.style!.base!.width, r.style!.base!.justify], ['fill', 'center'])
    const list = r.children![0]
    assert.deepEqual([list.kind, list.props?.marker, list.style!.base!.gap, list.style!.base!.direction, list.style!.base!.align], ['list', 'none', 4, 'row', 'center'])
    for (const k of list.children!) assert.equal(k.kind, 'row', look)
  }
})

test('the default look is Previous, 1, 2, 3, an ellipsis and Next; the numbers look is 1, 2, 3', () => {
  const ids = (look: string) => inserted(look).children![0].children!.map((li) => li.id.replace('pg1.', ''))
  assert.deepEqual(ids('default'), ['pv', 'i1', 'i2', 'i3', 'el', 'nx'])
  assert.deepEqual(ids('numbers'), ['i1', 'i2', 'i3'])
})

// R6: the number links are the exact shadcn.button at size icon; only the label's 14 px (text-sm) differs from the icon size's 16 px
test('a number is the exact shadcn.button: ghost at size icon, the active one outline, with a 14 px label over 20', () => {
  for (const look of LOOKS) {
    const root = inserted(look)
    for (const n of [1, 3]) assert.deepEqual(withoutText(find(root, `n${n}`).style!), withoutText(kit('ghost', 'icon')), `${look} n${n}`)
    assert.deepEqual(withoutText(find(root, 'n2').style!), withoutText(kit('outline', 'icon')), `${look} active`)
    for (const n of [1, 2, 3]) assert.deepEqual([find(root, `n${n}`).style!.base!.size, find(root, `n${n}`).style!.base!.lineHeight], [14, 20 / 14])
  }
  assert.deepEqual(withoutText(styleOf('ghost', 'icon')), withoutText(kit('ghost', 'icon')))
})

test('a number is a 36 px square; its label and link are settings, and a link defaults to the home page', () => {
  const n = find(inserted(), 'n1')
  assert.deepEqual([n.style!.base!.width, n.style!.base!.height], [px(36), px(36)])
  assert.deepEqual([n.props!.label, n.props!.link], ['1', { page: '/' }])
})

const shadcnButton = (root: Node, id: string) => nodes(root).find((x) => x.id === `pg1.${id}`)!

// R6: Previous and Next are each two exact shadcn.button ghost buttons (size default), shown by layer: the desktop one with the word and a chevron shape behind, the phone's with the 16 px icon only. They differ from the kit's
// button only in the padding `has-[>svg]:px-3` and `gap-1` give (8 12 8 32 for Previous; 8 32 8 12 for Next: 12 + 16 + 4) and the phone layer.
test('Previous and Next are the exact shadcn.button ghost at size default: the desktop button differs in its padding and its phone layer, the phone button in its padding, size and display', () => {
  const root = inserted()
  const ghost = kit('ghost', 'default')
  for (const [id, padding] of [['pvd', [8, 12, 8, 32]], ['nxd', [8, 32, 8, 12]]] as const) {
    const b = find(root, id)
    assert.equal(b.kind, 'button')
    const { padding: _p, ...base } = b.style!.base!
    const { padding: _g, ...ghostBase } = ghost.base!
    assert.deepEqual(b.style!.base!.padding, padding, id)
    assert.deepEqual({ ...b.style, base, phone: undefined }, { ...ghost, base: ghostBase, phone: undefined }, id)
    assert.deepEqual(b.style!.phone, { hidden: true }, id)
  }
  for (const id of ['pvm', 'nxm']) {
    const b = find(root, id)
    const { padding, size, hidden, ...base } = b.style!.base!
    const { padding: _g, size: _s, ...ghostBase } = ghost.base!
    assert.deepEqual([padding, size, hidden], [[0, 12, 0, 12], 16, true], id)
    assert.deepEqual({ ...b.style, base, phone: undefined }, { ...ghost, base: ghostBase, phone: undefined }, id)
    assert.deepEqual(b.style!.phone, { hidden: false }, id)
    assert.deepEqual([b.props!.iconOnly, b.props!.link], [true, { page: '/' }], id)
  }
  assert.deepEqual([find(root, 'pvm').props!.icon, find(root, 'nxm').props!.icon], ['chevron-left', 'chevron-right'])
  assert.deepEqual([find(root, 'pv').children!.map((k) => k.id.replace('pg1.', '')), find(root, 'nx').children!.map((k) => k.id.replace('pg1.', ''))], [['pvd', 'pvm'], ['nxd', 'nxm']])
  assert.equal(shadcnButton(root, 'pvd').children!.length, 1)
})

test('the chevron of Previous and Next is a 16 px round-capped shape behind the word, in the text colour', () => {
  const root = inserted()
  for (const [id, x] of [['pvds', 12], ['nxds', 46.7]] as const) {
    const sh = find(root, id)
    assert.equal(sh.kind, 'shape')
    assert.deepEqual([sh.placement, sh.style!.base!.width, sh.style!.base!.height, sh.props!.fill], [{ mode: 'behind', x, y: 10 }, px(16), px(16), { style: 'shadcn-foreground' }], id)
  }
})

test('the desktop button is hidden on a phone and the phone button above it', () => {
  const page = compilePage(siteWith(inserted()), 'home', { registry })
  assert.ok(page.ok)
  assert.match(page.css, /@media \(max-width: 600px\)\{[^@]*display:none/)
})

// shadcn's PaginationPrevious and PaginationNext carry aria-label "Go to previous page" and "Go to next page": the phone's button is named so; the desktop button's name is its word
test('the phone buttons are named as shadcn names the links, and the active number has no aria-current (gap pagination-aria-current)', () => {
  const root = inserted()
  assert.deepEqual([find(root, 'pvm').props!.label, find(root, 'nxm').props!.label, find(root, 'pvd').props!.label, find(root, 'nxd').props!.label], ['Go to previous page', 'Go to next page', 'Previous', 'Next'])
  const page = compilePage(siteWith(root), 'home', { registry })
  assert.ok(page.ok)
  // a button has no `current` prop: when core adds one this fails and the gap closes
  assert.ok(!/<[a-z]+ [^>]*aria-current/.test(page.html))
})

// the numbers look has no Previous or Next: a setting for a part a look lacks changes nothing (core skips a missing node id)
test('the Previous and Next link settings leave the numbers look unchanged', () => {
  const root = inserted('numbers')
  for (const [k, v] of [['previousLink', { page: '/p' }], ['nextLink', { page: '/n' }]] as const) assert.deepEqual(set(root, k, v as never), root, k)
})

// An owner ruling: shadcn's words are not settings. The words and the phone names are what shadcn writes, and what the guide says.
test('pagination has no previous/next/previousName/nextName settings; it reads Previous and Next and names them as shadcn does', () => {
  const keys = registry.block(ID)!.settings.map((s) => s.key)
  for (const k of ['previous', 'next', 'previousName', 'nextName']) assert.ok(!keys.includes(k), k)
  assert.deepEqual(keys.filter((k) => /previous|next/i.test(k)), ['previousLink', 'nextLink'])
  const root = inserted()
  assert.deepEqual(['pvd', 'nxd', 'pvm', 'nxm'].map((id) => find(root, id).props!.label), ['Previous', 'Next', 'Go to previous page', 'Go to next page'])
  assert.deepEqual(Object.keys(readSettings(registry, root)).filter((k) => /previous|next/i.test(k)).sort(), ['nextLink', 'previousLink'])
  assert.equal(applySetting(registry, root, 'previous', 'Back').ok, false)
  // the block id stays; the version is 2 (the button's transition changed the tree)
  assert.deepEqual([registry.block(ID)!.id, registry.block(ID)!.version], [ID, 2])
  assert.ok(isAsInserted(registry, root))
})

// A tree saved while the words were settings keeps the words it was given; it compiles and validates, and its links still change.
test('a tree saved with other words still compiles, validates, and takes the link settings', () => {
  let old = inserted()
  for (const [id, label] of [['pvd', 'Back'], ['pvm', 'Go back'], ['nxd', 'Forward'], ['nxm', 'Go forward']] as const) find(old, id).props!.label = label
  assert.deepEqual(validateSite(siteWith(old), registry), [])
  assert.equal(isAsInserted(registry, old), false, 'the README migration note says so: its allow entries stop reaching it, its settings still apply')
  const page = compilePage(siteWith(old), 'home', { registry })
  assert.ok(page.ok)
  for (const w of ['Back', 'Go back', 'Forward', 'Go forward']) assert.ok(page.html.includes(w), w)
  old = set(old, 'previousLink', { page: '/prev' })
  assert.deepEqual(['pvd', 'pvm'].map((id) => find(old, id).props!.link), [{ page: '/prev' }, { page: '/prev' }])
  assert.deepEqual(['pvd', 'nxd'].map((id) => find(old, id).props!.label), ['Back', 'Forward'])
})

test('the ellipsis is a 36 px square of three dots in the text colour, 16 px, stroke 2', () => {
  const dots = find(inserted(), 'dots')
  assert.deepEqual([dots.style!.base!.width, dots.style!.base!.height], [px(16), px(16)])
  assert.deepEqual(dots.props!.stroke, { color: { style: 'shadcn-foreground' }, width: 2 })
  assert.deepEqual([find(inserted(), 'eli').style!.base!.width, find(inserted(), 'eli').style!.base!.height], [px(36), px(36)])
})

test('labels, links, the active page, and the Previous and Next links apply to their own part and read back', () => {
  let root = inserted()
  const s = (k: string, v: unknown) => { root = set(root, k, v as never) }
  s('label1', 'One'); s('label2', 'Two'); s('label3', 'Three')
  s('link1', { url: 'https://example.com/1' }); s('link2', { page: '/two' }); s('link3', { email: 'a@example.com' })
  s('previousLink', { page: '/prev' }); s('nextLink', { page: '/next' })
  assert.deepEqual([1, 2, 3].map((n) => find(root, `n${n}`).props!.label), ['One', 'Two', 'Three'])
  assert.deepEqual(find(root, 'n1').props!.link, { url: 'https://example.com/1' })
  assert.deepEqual(find(root, 'n3').props!.link, { email: 'a@example.com' })
  // the link is on both buttons of an item
  assert.deepEqual(['pvd', 'pvm', 'nxd', 'nxm'].map((id) => find(root, id).props!.link), [{ page: '/prev' }, { page: '/prev' }, { page: '/next' }, { page: '/next' }])
  const read = readSettings(registry, root)
  assert.deepEqual([read.label1, read.label2, read.previousLink, read.nextLink], ['One', 'Two', { page: '/prev' }, { page: '/next' }])
})

test('the active setting outlines one number and leaves the others ghost; choosing again moves it; it is the exact variant each time', () => {
  for (const look of LOOKS) {
    let root = inserted(look)
    for (const a of ['1', '3', '2', '1']) {
      root = set(root, 'active', a)
      for (const n of [1, 2, 3]) assert.deepEqual(withoutText(find(root, `n${n}`).style!), withoutText(kit(String(n) === a ? 'outline' : 'ghost', 'icon')), `${look} active ${a} n${n}`)
    }
  }
})

test('every colour is a shadcn palette colour', () => {
  for (const look of LOOKS)
    for (const n of nodes(inserted(look)))
      for (const layer of Object.values(n.style ?? {}))
        for (const [k, v] of Object.entries(layer as Record<string, unknown>))
          if (['bg', 'color', 'borderColor'].includes(k)) assert.ok(v === TRANSPARENT || /^shadcn-/.test((v as { style?: string }).style ?? ''), `${look} ${n.id} ${k}`)
})

test('both looks validate on emptySite and compile to a nav, a list, items and links that each have an href', () => {
  for (const look of LOOKS) {
    const site = siteWith(inserted(look))
    assert.deepEqual(validateSite(site, registry), [], look)
    const page = compilePage(site, 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    assert.match(page.html, /<nav [^>]*><ul /)
    assert.equal((page.html.match(/<li /g) ?? []).length, look === 'default' ? 6 : 3)
    const anchors = page.html.match(/<a\b[^>]*>/g) ?? []
    assert.equal(anchors.length, look === 'default' ? 7 : 3, look)
    for (const a of anchors) assert.match(a, /href=/)
  }
})

// R6: every button part has an allow entry (a 36 px button is under core's 44 px target; the allow says it is shadcn's size), except the two word buttons: they are hidden on a phone, the only layout tap-target is read at (core measure/checks.ts:667), so no check can reach them
const HIDDEN_ON_PHONE = ['nxd', 'pvd']
test('the ui plug-in allows a tap target below 44 px on every button part of both looks that a phone shows', () => {
  const parts = new Set(LOOKS.flatMap((look) => nodes(inserted(look)).filter((n) => n.kind === 'button').map((n) => n.id.replace('pg1.', ''))))
  assert.deepEqual([...parts].sort(), ['n1', 'n2', 'n3', 'nxd', 'nxm', 'pvd', 'pvm'])
  for (const part of parts) assert.equal(ui.allow!.some((a) => a.rule === 'tap-target' && a.block === ID && a.part === part), !HIDDEN_ON_PHONE.includes(part), part)
  for (const part of HIDDEN_ON_PHONE) assert.equal(inserted('default').children!.flatMap((c) => nodes(c)).find((n) => n.id === `pg1.${part}`)!.style!.phone!.hidden, true, `${part} is shown on a phone`)
})

// the cover link is gone: no part of the block needs any allow but the tap target
test('the ui plug-in allows nothing for pagination but the tap target of its buttons', () => {
  assert.deepEqual(ui.allow!.filter((a) => a.block === ID && a.rule !== 'tap-target'), [])
})

// the column is the page's own root; the block's kinds are row, list, button and shape
const profile = { kinds: ['column', 'row', 'list', 'button', 'shape'], blocks: [ID], layout: 'desktop' as const, elements: 40, depth: 8 }
const surfaceWith = (p: typeof profile) => {
  const r = createSurface({ registry, profile: p, look: LOOK })
  assert.ok(r.ok)
  return r.surface
}
const op = (look: string) => ({ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: ID, look, id: 'pg1' }) as never

test('a surface with the kinds and shadcn.pagination in blocks inserts both looks; without the list kind or the block it refuses', () => {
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

test('the ellipsis is a shape: without the shape kind the default look is refused and the numbers look is not', () => {
  const noShape = surfaceWith({ ...profile, kinds: profile.kinds.filter((k) => k !== 'shape') })
  assert.equal(noShape.apply([op('default')]).ok, false)
  assert.equal(surfaceWith({ ...profile, kinds: profile.kinds.filter((k) => k !== 'shape') }).apply([op('numbers')]).ok, true)
})

test('the guide names the tier, the kinds, the looks, the settings and the link forms, and fits 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === ID)!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/safe in a surface/i.test(g), 'tier')
  assert.ok(/row, list and button kinds \(shape for the ellipsis and the chevrons\)/.test(g), 'kinds')
  for (const w of [...LOOKS, 'label1', 'label3', 'link1', 'link3', 'active', 'previousLink', 'nextLink']) assert.ok(g.includes(w), w)
  for (const w of ['previousName', 'nextName']) assert.ok(!g.includes(w), w)
  assert.ok(/default look only/.test(g), 'Previous and Next are the default look only')
  assert.ok(!/column/.test(g), 'no column kind')
  assert.ok(/\{url\}, \{page\} or \{email\}/.test(g), 'link forms')
})
