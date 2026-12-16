import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, readSettings, validateSite } from '@culmjs/core'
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

test('Previous and Next are a ghost-button row (padding 12, radius 8, 36 px high, 16 px chevron, 14 px label, gap 4) with a transparent link over it that draws the 3 px ring', () => {
  const root = inserted()
  for (const [id, chev, word] of [['pv', 'pvi', 'pvw'], ['nx', 'nxi', 'nxw']]) {
    const row = find(root, id).style!
    assert.deepEqual([row.base!.padding, row.base!.radius, row.base!.minHeight, row.base!.gap, row.base!.position], [[8, 12, 8, 12], 8, px(36), 4, 'relative'])
    const ghost = styleOf('ghost')
    assert.deepEqual([row.base!.color, row.hover], [ghost.base!.color, ghost.hover])
    assert.equal(find(root, chev).style!.base!.size, 16)
    const w = find(root, word).style!
    assert.deepEqual([w.base!.size, w.base!.weight, w.phone!.hidden], [14, 500, true])
  }
  for (const id of ['pvc', 'nxc']) {
    const c = find(root, id)
    assert.equal(c.kind, 'button')
    assert.equal(c.style!.base!.position, 'absolute')
    assert.deepEqual(c.style!.focus, styleOf('ghost').focus)
    assert.deepEqual(c.props!.link, { page: '/' })
    // the label is its name for screen readers and draws nothing: a transparent text would be a 1:1 contrast finding that no allow can lower (core's floor is 3:1)
    assert.deepEqual([c.props!.iconOnly, c.style!.base!.color], [true, TRANSPARENT])
  }
  // the chevrons point away from the words: Previous is chevron-left then the word, Next is the word then chevron-right
  assert.deepEqual([find(root, 'pvi').props!.name, find(root, 'nxi').props!.name], ['chevron-left', 'chevron-right'])
  assert.deepEqual(find(root, 'pv').children!.map((k) => k.id.replace('pg1.', '')), ['pvi', 'pvw', 'pvc'])
  assert.deepEqual(find(root, 'nx').children!.map((k) => k.id.replace('pg1.', '')), ['nxw', 'nxi', 'nxc'])
})

test('the words of Previous and Next are hidden on a phone (hidden sm:block): the layer is on the label, not the chevron', () => {
  const root = inserted()
  assert.equal(find(root, 'pvw').style!.phone!.hidden, true)
  assert.equal(find(root, 'nxw').style!.phone!.hidden, true)
  assert.equal(find(root, 'pvi').style!.phone, undefined)
  const page = compilePage(siteWith(root), 'home', { registry })
  assert.ok(page.ok)
  assert.match(page.css, /@media \(max-width: 600px\)\{[^@]*display:none/)
})

// shadcn's PaginationPrevious and PaginationNext carry aria-label "Go to previous page" and "Go to next page": the cover link's label is the name a screen reader hears
test('the links of Previous and Next are named as shadcn names them, and the active number has no aria-current (gap pagination-aria-current)', () => {
  const root = inserted()
  assert.deepEqual([find(root, 'pvc').props!.label, find(root, 'nxc').props!.label], ['Go to previous page', 'Go to next page'])
  const page = compilePage(siteWith(root), 'home', { registry })
  assert.ok(page.ok)
  // a button has no `current` prop: when core adds one this fails and the gap closes
  assert.ok(!/<[a-z]+ [^>]*aria-current/.test(page.html))
})

// the numbers look has no Previous or Next: a setting for a part a look lacks changes nothing (core skips a missing node id)
test('the Previous and Next settings leave the numbers look unchanged', () => {
  const root = inserted('numbers')
  for (const [k, v] of [['previous', 'Back'], ['next', 'Forward'], ['previousName', 'Go back'], ['nextName', 'Go forward'], ['previousLink', { page: '/p' }], ['nextLink', { page: '/n' }]] as const) assert.deepEqual(set(root, k, v as never), root, k)
})

test('the ellipsis is a 36 px square of three dots in the text colour, 16 px, stroke 2', () => {
  const dots = find(inserted(), 'dots')
  assert.deepEqual([dots.style!.base!.width, dots.style!.base!.height], [px(16), px(16)])
  assert.deepEqual(dots.props!.stroke, { color: { style: 'shadcn-foreground' }, width: 2 })
  assert.deepEqual([find(inserted(), 'eli').style!.base!.width, find(inserted(), 'eli').style!.base!.height], [px(36), px(36)])
})

test('labels, links, the active page, Previous and Next apply to their own part and read back', () => {
  let root = inserted()
  const s = (k: string, v: unknown) => { root = set(root, k, v as never) }
  s('label1', 'One'); s('label2', 'Two'); s('label3', 'Three')
  s('link1', { url: 'https://example.com/1' }); s('link2', { page: '/two' }); s('link3', { email: 'a@example.com' })
  s('previous', 'Back'); s('next', 'Forward'); s('previousName', 'Go back'); s('nextName', 'Go forward'); s('previousLink', { page: '/prev' }); s('nextLink', { page: '/next' })
  assert.deepEqual([1, 2, 3].map((n) => find(root, `n${n}`).props!.label), ['One', 'Two', 'Three'])
  assert.deepEqual(find(root, 'n1').props!.link, { url: 'https://example.com/1' })
  assert.deepEqual(find(root, 'n3').props!.link, { email: 'a@example.com' })
  assert.deepEqual([find(root, 'pvw').props!.runs, find(root, 'pvc').props!.label], [[{ text: 'Back' }], 'Go back'])
  assert.deepEqual([find(root, 'nxw').props!.runs, find(root, 'nxc').props!.label], [[{ text: 'Forward' }], 'Go forward'])
  assert.deepEqual([find(root, 'pvc').props!.link, find(root, 'nxc').props!.link], [{ page: '/prev' }, { page: '/next' }])
  const read = readSettings(registry, root)
  assert.deepEqual([read.label1, read.label2, read.previous, read.next, read.previousLink], ['One', 'Two', 'Back', 'Forward', { page: '/prev' }])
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
    assert.equal(anchors.length, look === 'default' ? 5 : 3, look)
    for (const a of anchors) assert.match(a, /href=/)
  }
})

// R6: every button part has an allow entry (a 36 px button is under core's 44 px target; the allow says it is shadcn's size)
test('the ui plug-in allows a tap target below 44 px on every button part of both looks', () => {
  const parts = new Set(LOOKS.flatMap((look) => nodes(inserted(look)).filter((n) => n.kind === 'button').map((n) => n.id.replace('pg1.', ''))))
  assert.deepEqual([...parts].sort(), ['n1', 'n2', 'n3', 'nxc', 'pvc'])
  for (const part of parts) assert.ok(ui.allow!.some((a) => a.rule === 'tap-target' && a.block === ID && a.part === part), part)
})

// the cover lies over the row's icon and word on purpose: culm check's overlap finding names two nodes, so each needs an entry
test('the ui plug-in allows the overlap of the cover link with the icon and the word of Previous and Next', () => {
  for (const part of ['pvi', 'pvw', 'pvc', 'nxi', 'nxw', 'nxc']) assert.ok(ui.allow!.some((a) => a.rule === 'overlap' && a.block === ID && a.part === part), part)
})

const profile = { kinds: ['column', 'row', 'list', 'button', 'icon', 'text', 'shape'], blocks: [ID], layout: 'desktop' as const, elements: 40, depth: 8 }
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
  assert.ok(/column, row, list, button, icon and text kinds \(shape for the ellipsis\)/.test(g), 'kinds')
  for (const w of [...LOOKS, 'label1', 'label3', 'link1', 'link3', 'active', 'previous', 'next', 'previousName', 'nextName', 'previousLink', 'nextLink']) assert.ok(g.includes(w), w)
  assert.ok(/\{url\}, \{page\} or \{email\}/.test(g), 'link forms')
})
