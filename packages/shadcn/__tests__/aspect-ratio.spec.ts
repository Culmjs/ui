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

const inserted = (look = '16-9', id = 'ar1'): Node => {
  const r = insertBlock(registry, 'shadcn.aspect-ratio', look, id)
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

test('16-9 and 1-1 are a named relative box with the aspect decl, rounded-lg (10 px) and the muted fill, holding one picture', () => {
  for (const [look, ratio] of [['16-9', 16 / 9], ['1-1', 1]] as const) {
    const root = inserted(look)
    assert.deepEqual([root.kind, root.name, root.slot], ['box', 'Aspect ratio', {}], look)
    assert.deepEqual(root.style!.base, { position: 'relative', width: 'fill', aspect: ratio, radius: 10, bg: c('muted') }, look)
    assert.deepEqual(root.children!.map((n) => [n.kind, n.id]), [['image', 'ar1.image']], look)
  }
})

// next/image `fill` is position absolute, 100% by 100%, inset 0; the demo's class is "h-full w-full rounded-lg object-cover dark:brightness-[0.2] dark:grayscale"
test('the picture fills the box (absolute, inset 0), is rounded-lg, covers, and is dimmed and grey in dark', () => {
  const img = inserted().children![0]
  assert.deepEqual(img.style!.base, { position: 'absolute', inset: { top: { n: 0, unit: 'px' }, left: { n: 0, unit: 'px' } }, width: 'fill', height: 'fill', radius: 10, fit: 'cover' })
  assert.deepEqual(img.style!.dark, { filter: { brightness: 0.2, grayscale: 1 } })
  assert.deepEqual(img.props, { alt: '', fit: 'cover' })
})

test('ratio, src and alt write the box and the picture and read back; an empty src removes the address', () => {
  let root = inserted()
  root = set(set(set(root, 'ratio', 2), 'src', 'https://example.com/a.jpg'), 'alt', 'A lake')
  assert.equal(root.style!.base!.aspect, 2)
  assert.deepEqual([root.children![0].props!.src, root.children![0].props!.alt], ['https://example.com/a.jpg', 'A lake'])
  assert.deepEqual(readSettings(registry, root), { ratio: 2, src: 'https://example.com/a.jpg', alt: 'A lake' })
  root = set(root, 'src', '')
  assert.equal(root.children![0].props!.src, undefined)
  assert.equal(set(inserted(), 'ratio', 9).style!.base!.aspect, 4, 'the setting clamps to 0.25 to 4')
  assert.equal(isAsInserted(registry, inserted()), true)
})

test('every look validates and compiles, with and without a picture, and the page css carries aspect-ratio, the clip radius and the dark filter', () => {
  for (const look of ['16-9', '1-1']) {
    for (const root of [inserted(look), set(inserted(look), 'src', 'https://example.com/a.jpg')]) {
      const site = siteWith(root)
      assert.deepEqual(validateSite(site, registry), [], look)
      const page = compilePage(site, 'home', { registry })
      assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
      assert.match(page.css, /aspect-ratio:/)
      assert.match(page.css, /filter:brightness\(0\.2\) grayscale\(1\)/)
    }
  }
})

test('every colour is a shadcn palette colour, and no hex', () => {
  const s = JSON.stringify(inserted())
  assert.ok(!/#[0-9a-fA-F]{3,8}"/.test(s))
  assert.ok(!s.replace(/"style":"shadcn-[a-z0-9-]+"/g, '').includes('"style":"'))
})

const profile = { kinds: ['column', 'box', 'image'], blocks: ['shadcn.aspect-ratio'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = { op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.aspect-ratio', look: '16-9', id: 'ar1' } as never

test('a surface listing box, image and shadcn.aspect-ratio inserts it; without image it is refused with surface.kind, without the block with surface.block', () => {
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  const r = made.surface.apply([op])
  assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
  const narrow = createSurface({ registry, profile: { ...profile, kinds: ['column', 'box'] }, look: LOOK })
  assert.ok(narrow.ok)
  const n = narrow.surface.apply([op])
  assert.ok(!n.ok)
  assert.ok(n.problems.every((p) => p.rule === 'surface.kind'))
  const none = createSurface({ registry, profile: { ...profile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(none.ok)
  const m = none.surface.apply([op])
  assert.ok(!m.ok)
  assert.equal(m.problems[0].rule, 'surface.block')
})

test('the shadcn.aspect-ratio guide names the tier, the kinds, the looks and the settings, within 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.aspect-ratio')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/safe in a surface/i.test(g) && /box and image kinds/.test(g), 'tier and kinds')
  for (const w of ['16-9', '1-1', 'ratio', 'src', 'alt']) assert.ok(g.includes(w), w)
})
