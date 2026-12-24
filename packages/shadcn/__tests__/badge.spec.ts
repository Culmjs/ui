import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui, { makePlugin } from '../src/index.ts'
import { c, DESTRUCTIVE_TINT } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const VARIANTS = ['default', 'secondary', 'destructive', 'outline', 'ghost', 'link']
const inserted = (look = 'default', id = 'bd1'): Node => {
  const r = insertBlock(registry, 'shadcn.badge', look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const part = (root: Node, id: string): Node => {
  const find = (n: Node): Node | undefined => (n.id.endsWith(`.${id}`) ? n : (n.children ?? []).map(find).find(Boolean))
  return find(root)!
}
const siteWith = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [n]
  return site
}

test('the root is a named row as wide as its badge with an empty slot; the default look holds a pill row with a span text, the link look a button', () => {
  const root = inserted()
  assert.equal(root.kind, 'row')
  assert.equal(root.name, 'Badge')
  assert.deepEqual(root.slot, {})
  assert.equal(root.style?.base?.width, 'fit')
  const badge = part(root, 'badge')
  assert.equal(badge.style?.base?.radius, 999)
  assert.equal(part(root, 'label').props?.level, 'span')
  const link = part(inserted('link'), 'link')
  assert.equal(link.kind, 'button')
  assert.deepEqual(link.props?.link, { page: '/' })
})

test('the badge is 12 px text over 16 at weight 500 with padding 2 8 (3 9 where the border is the transparent one: the fill paints under it)', () => {
  const root = inserted()
  const label = part(root, 'label').style!.base!
  assert.deepEqual([label.size, label.weight, label.lineHeight], [12, 500, 16 / 12])
  const b = part(root, 'badge').style!.base!
  assert.deepEqual([b.gap, b.padding, b.border], [4, [3, 9, 3, 9], undefined])
  assert.deepEqual(part(set(root, 'variant', 'outline'), 'badge').style?.base?.padding, [2, 8, 2, 8])
})

test('label applies to the span look and reads back; linkLabel and link reach the link look only', () => {
  const root = set(inserted(), 'label', 'Beta')
  assert.deepEqual(part(root, 'label').props?.runs, [{ text: 'Beta' }])
  assert.equal(readSettings(registry, root).label, 'Beta')
  assert.equal(readSettings(registry, root).linkLabel, undefined)
  assert.deepEqual(set(inserted(), 'linkLabel', 'x'), inserted())
  const l = set(set(inserted('link'), 'linkLabel', 'Docs'), 'link', { url: 'https://culm.dev' })
  assert.equal(part(l, 'link').props?.label, 'Docs')
  assert.deepEqual(part(l, 'link').props?.link, { url: 'https://culm.dev' })
  assert.deepEqual(set(inserted('link'), 'label', 'x'), inserted('link'))
})

test('each of shadcn\'s six variants applies and reads back, default by default, in both looks', () => {
  for (const look of ['default', 'link']) {
    assert.equal(readSettings(registry, inserted(look)).variant, 'default')
    for (const v of VARIANTS) assert.equal(readSettings(registry, set(inserted(look), 'variant', v)).variant, v, `${look} ${v}`)
  }
})

test('default and secondary are the primary and secondary fills; destructive is destructive with white text and its dark fill in the dark layer', () => {
  const d = part(set(inserted(), 'variant', 'default'), 'badge').style!
  assert.deepEqual([d.base?.bg, d.base?.color], [c('primary'), c('primary-foreground')])
  assert.deepEqual([part(set(inserted(), 'variant', 'secondary'), 'badge').style?.base?.bg, part(set(inserted(), 'variant', 'secondary'), 'badge').style?.base?.color], [c('secondary'), c('secondary-foreground')])
  const x = part(set(inserted(), 'variant', 'destructive'), 'badge').style!
  assert.deepEqual([x.base?.bg, x.base?.color, x.dark?.bg], [c('destructive'), '#ffffff', DESTRUCTIVE_TINT[60].dark])
})

test('outline is a 1 px border colour, foreground text and no fill; ghost has no fill or colour of its own; link is primary text', () => {
  const o = part(set(inserted(), 'variant', 'outline'), 'badge').style!.base!
  assert.deepEqual([o.border, o.bg, o.color], [{ width: 1, color: c('border') }, undefined, c('foreground')])
  const g = part(set(inserted(), 'variant', 'ghost'), 'badge').style!.base!
  assert.deepEqual([g.bg, g.color, g.border], [undefined, undefined, undefined])
  assert.deepEqual([part(set(inserted(), 'variant', 'link'), 'badge').style?.base?.color, part(set(inserted(), 'variant', 'link'), 'badge').style?.base?.underlineOffset], [c('primary'), 4])
})

test('only the link look hovers and shows a focus ring: the span look never gets a hover or focus layer, whatever the variant', () => {
  for (const v of VARIANTS) {
    const span = part(set(inserted(), 'variant', v), 'badge').style!
    assert.equal(span.hover, undefined, v)
    assert.equal(span.focus, undefined, v)
  }
  const l = (v: string) => part(set(inserted('link'), 'variant', v), 'link').style!
  assert.deepEqual(l('default').hover?.bg, c('primary-90'))
  assert.deepEqual(l('secondary').hover?.bg, c('secondary-90'))
  assert.deepEqual(l('destructive').hover?.bg, DESTRUCTIVE_TINT[90].light)
  assert.deepEqual([l('outline').hover?.bg, l('outline').hover?.color], [c('accent'), c('accent-foreground')])
  assert.equal(l('link').hover?.underline, true)
  assert.deepEqual(l('default').focus?.shadow, [{ x: 0, y: 0, blur: 0, spread: 3, color: c('ring-50') }])
  assert.deepEqual(l('destructive').focus?.shadow, [{ x: 0, y: 0, blur: 0, spread: 3, color: DESTRUCTIVE_TINT[20].light }])
  assert.deepEqual(l('outline').focus?.borderColor, c('ring'))
})

test('going back to default restores the tree as inserted, in both looks', () => {
  for (const look of ['default', 'link'])
    for (const v of VARIANTS.slice(1)) assert.deepEqual(set(set(inserted(look), 'variant', v), 'variant', 'default'), inserted(look), `${look} ${v}`)
})

test('both looks validate and compile with every variant: a span, or an <a>', () => {
  for (const look of ['default', 'link'])
    for (const v of VARIANTS) {
      const site = siteWith(set(inserted(look), 'variant', v))
      assert.deepEqual(validateSite(site, registry), [], `${look} ${v}`)
      const page = compilePage(site, 'home', { registry })
      assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
      assert.match(page.html, look === 'link' ? /<a [^>]*href=/ : /<span class="c\d+">Badge<\/span>/)
    }
})

const surfaceProfile = { kinds: ['column', 'row', 'text', 'icon'], blocks: ['shadcn.badge'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = { op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.badge', look: 'default', id: 'bd1' }

test('a surface listing the row, text and icon kinds and shadcn.badge inserts it; the link look needs button too, a profile without icon refuses the span look (surface.kind on its icon node), and a profile without the block refuses it', () => {
  const made = createSurface({ registry, profile: surfaceProfile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  const r = made.surface.apply([op as never])
  assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
  const linkOp = { ...op, look: 'link', id: 'bd2' } as never
  const noButton = made.surface.apply([linkOp])
  assert.ok(!noButton.ok)
  assert.ok(noButton.problems.some((p) => p.rule === 'surface.kind'), JSON.stringify(noButton.problems))
  // the span look holds an icon node (hidden until the icon setting names one): core's message is "A surface cannot have a kind its profile does not list." (surface.kind)
  const noIcon = createSurface({ registry, profile: { ...surfaceProfile, kinds: ['column', 'row', 'text'] }, look: LOOK })
  assert.ok(noIcon.ok)
  const ni = noIcon.surface.apply([op as never])
  assert.ok(!ni.ok)
  assert.deepEqual(ni.problems.map((p) => [p.rule, p.nodeId]), [['surface.kind', 'bd1.icon']])
  const narrow = createSurface({ registry, profile: { ...surfaceProfile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(narrow.ok)
  const n = narrow.surface.apply([op as never])
  assert.ok(!n.ok)
  assert.equal(n.problems[0].rule, 'surface.block')
})

test('the shadcn.badge guide names the tier, the kinds and the six variants, within 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.badge')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/safe in a surface/i.test(g), 'tier')
  assert.ok(/row, text and icon kinds/.test(g), 'kinds')
  for (const v of VARIANTS) assert.ok(g.includes(v), v)
})

// transition-[color,box-shadow] on the <a>; core has no box-shadow-only transition, so `colour` (colour, background, border) covers the hover fill the audit asks for.
test('the link badge transitions its colours over 150 ms; the span badge, which never hovers, has none', () => {
  const want = { what: 'colour', ms: 150, ease: 'smooth' }
  for (const v of VARIANTS) {
    const root = set(inserted('link'), 'variant', v)
    assert.deepEqual(part(root, 'link').style?.base?.transition, want, v)
    assert.equal(part(set(inserted('default'), 'variant', v), 'badge').style?.base?.transition, undefined, v)
  }
})

test('badge takes an icon setting drawn at size-3 with gap-1, on the span look and on the link look', () => {
  const setting = registry.block('shadcn.badge')!.settings!.find((s) => s.key === 'icon')!
  assert.ok(setting)
  // the span look: a 12 px icon node (size-3) before the label, hidden until named; the row's gap is 4 px (gap-1)
  const span = inserted('default')
  assert.equal(part(span, 'icon').kind, 'icon')
  assert.equal(part(span, 'icon').style?.base?.size, 12)
  assert.equal(part(span, 'icon').style?.base?.hidden, true)
  assert.equal(part(span, 'badge').style?.base?.gap, 4)
  assert.deepEqual(part(span, 'badge').children!.map((n) => n.id.split('.').pop()), ['icon', 'label'])
  const shown = set(span, 'icon', 'check')
  assert.equal(part(shown, 'icon').props?.name, 'check')
  assert.equal(part(shown, 'icon').style?.base?.hidden, undefined)
  assert.equal(readSettings(registry, shown).icon, 'check')
  const cleared = set(shown, 'icon', '')
  assert.equal(part(cleared, 'icon').style?.base?.hidden, true)
  assert.ok(!readSettings(registry, cleared).icon)
  // the <a> is a button: its icon is drawn at 1em, which is the 12 px font (size-3), 4 px from the label (gap-1)
  const link = set(inserted('link'), 'icon', 'check')
  assert.equal(part(link, 'link').props?.icon, 'check')
  assert.equal(part(link, 'link').style?.base?.size, 12)
  assert.equal(part(link, 'link').style?.base?.gap, 4)
  assert.equal(readSettings(registry, link).icon, 'check')
  assert.deepEqual(set(link, 'icon', ''), inserted('link'))
  for (const look of ['default', 'link'])
    for (const v of VARIANTS) {
      const site = siteWith(set(set(inserted(look), 'variant', v), 'icon', 'star'))
      assert.deepEqual(validateSite(site, registry), [], `${look} ${v}`)
      const page = compilePage(site, 'home', { registry })
      assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
      assert.match(page.html, /<svg/, `${look} ${v}`)
    }
  // an empty icon: the hidden node still compiles and validates
  assert.deepEqual(validateSite(siteWith(cleared), registry), [])
})

test('a fresh badge reads Icon back as empty on both looks and draws no icon', () => {
  for (const look of ['default', 'link']) {
    const root = inserted(look)
    assert.equal(readSettings(registry, root).icon, '', look)
    const site = siteWith(root)
    assert.deepEqual(validateSite(site, registry), [], look)
    const page = compilePage(site, 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    assert.doesNotMatch(page.html, /<svg/, look)
  }
  assert.equal(part(inserted('default'), 'icon').props?.name, undefined)
})

// has-data-[icon=inline-start]:pl-1.5 (nova, rhea): the padding on the icon's side is 6 with an icon and 8 without
for (const style of ['nova', 'rhea'] as const)
  test(`${style} badge: the icon takes 2 px of the start padding on both looks, gives it back, and a saved page opens the same`, () => {
    const reg = createRegistry()
    reg.use(makePlugin(style))
    const put = (root: Node, value: string): Node => {
      const r = applySetting(reg, root, 'icon', value)
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      return r.root
    }
    const compiled = (n: Node) => {
      const site = siteWith(n)
      assert.deepEqual(validateSite(site, reg), [])
      const page = compilePage(site, 'home', { registry: reg })
      assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
      return page.html
    }
    for (const look of ['default', 'link']) {
      const fresh = insertBlock(reg, 'shadcn.badge', look, 'bd1')
      assert.ok(fresh.ok)
      const on = put(fresh.root, 'check')
      const pad = (n: Node) => (look === 'link' ? (part(n, 'link').style!.base as { padding: number[] }).padding[3] : 8 + ((part(n, 'icon').style!.base as { margin: number[] }).margin[3] ?? 0))
      assert.equal(pad(on), 6, `${look}: with an icon`)
      const off = put(on, '')
      if (look === 'link') assert.equal(pad(off), 8, `${look}: without`)
      assert.deepEqual(off, fresh.root, `${look}: off is the fresh badge`)
      assert.deepEqual(put(off, 'check'), on, `${look}: on again`)
      const saved = JSON.parse(JSON.stringify(on)) as Node
      assert.equal(readSettings(reg, saved).icon, 'check', look)
      assert.equal(compiled(saved), compiled(on), look)
      // a variant keeps the icon's padding
      const v = applySetting(reg, on, 'variant', 'outline')
      assert.ok(v.ok)
      assert.equal(pad(v.root), 6, `${look}: a variant change`)
    }
  })

for (const style of ['nova', 'rhea'] as const)
  test(`${style} badge: a link saved before the icon took 2 px of the padding still reads, validates and compiles, and choosing its icon again gives 6`, () => {
    const reg = createRegistry()
    reg.use(makePlugin(style))
    const fresh = insertBlock(reg, 'shadcn.badge', 'link', 'bd1')
    assert.ok(fresh.ok)
    const old = JSON.parse(JSON.stringify(fresh.root)) as Node
    const link = part(old, 'link')
    link.props = { ...link.props, icon: 'check' } as Node['props']
    ;(link.style!.base as { padding: number[] }).padding = [1, 8, 1, 8]
    assert.equal(readSettings(reg, old).icon, 'check')
    const site = siteWith(old)
    assert.deepEqual(validateSite(site, reg), [])
    const page = compilePage(site, 'home', { registry: reg })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    const again = applySetting(reg, old, 'icon', 'check')
    assert.ok(again.ok)
    assert.equal((part(again.root, 'link').style!.base as { padding: number[] }).padding[3], 6)
  })

test('a surface applies the badge icon setting (an fn) with setBlockSetting', () => {
  const made = createSurface({ registry, profile: { ...surfaceProfile, kinds: [...surfaceProfile.kinds, 'button'] }, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  assert.ok(made.surface.apply([{ ...op, look: 'link' } as never]).ok)
  const r = made.surface.apply([{ op: 'setBlockSetting', tree: { page: 'home' }, id: 'bd1', key: 'icon', value: 'check' } as never])
  assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
})
