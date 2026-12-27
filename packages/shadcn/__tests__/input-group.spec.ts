import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { c, RING_ELSEWHERE, TRANSPARENT } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (look: string, id = 'g1'): Node => {
  const r = insertBlock(registry, 'shadcn.input-group', look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const inForm = (n: Node): Node => {
  const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
  assert.ok(f.ok)
  f.root.children = [n]
  return f.root
}
const siteWith = (n: Node, centre = false) => {
  const site = emptySite('Ada', LOOK)
  if (centre) site.centreMaxWidth = true
  site.pages[0].root.children = [n]
  return site
}
const kid = (n: Node, part: string): Node => n.children!.find((k) => k.id.endsWith(part))!

test('the group is a row of at least 36 px: border-input, rounded-md, shadow-xs, ringed while anything in it has focus, with the dark fill on the group and none on the children', () => {
  const n = inserted('start')
  assert.equal(n.kind, 'row')
  assert.deepEqual(n.style!.base, { width: 'fill', minHeight: { n: 36, unit: 'px' }, gap: 0, align: 'center', border: { width: 1, color: c('input') }, radius: 8, shadow: { style: 'shadcn-shadow-xs' }, transition: { what: 'all', ms: 150, ease: 'smooth' } })
  // the ring, with shadow-xs kept beside it
  assert.deepEqual((n.style as { focusWithin?: unknown }).focusWithin, { borderColor: c('ring'), shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: c('ring-50') }, { style: 'shadcn-shadow-xs' }] })
  assert.deepEqual(n.style!.dark, { bg: c('input-30') })
  assert.equal(kid(n, 'addon').style!.dark, undefined)
  assert.equal(kid(n, 'input').style!.dark, undefined)
})

test('start: a muted 14 px medium addon, then an input with pl-2, a clear fill and no border, radius or ring', () => {
  const n = inserted('start')
  assert.deepEqual(n.children!.map((k) => [k.id.replace(/^g1\./, ''), k.kind]), [['addon', 'text'], ['input', 'field']])
  const a = kid(n, 'addon').style!.base!
  assert.deepEqual([a.size, a.weight, a.color, a.padding], [14, 500, c('muted-foreground'), [6, 0, 6, 12]])
  const i = kid(n, 'input')
  assert.deepEqual([i.style!.base!.padding, i.style!.base!.border, i.style!.base!.radius, i.style!.base!.minHeight, i.style!.base!.bg], [[4, 12, 4, 8], { width: 0, color: c('input') }, 0, { n: 34, unit: 'px' }, TRANSPARENT])
  // shadcn's `focus-visible:ring-0`: a ring nothing shows (gap focus-mark-on-ancestor)
  assert.deepEqual(i.style!.focus, RING_ELSEWHERE)
  assert.deepEqual(i.slot, { grow: 1 })
})

test('end: an input with pr-2 and a 24 px ghost button of the kit\'s own style, 5 px radius, muted text; core\'s form rule is cancelled', () => {
  const n = inserted('end')
  assert.deepEqual(n.children!.map((k) => k.kind), ['field', 'button'])
  const b = kid(n, 'action').style!.base!
  assert.deepEqual([b.height, b.padding, b.radius, b.size, b.color, b.margin, b.minHeight, b.borderWidth], [{ n: 24, unit: 'px' }, [8, 8, 8, 8], 5, 14, c('muted-foreground'), [0, 4.8, 0, 0], { n: 0, unit: 'px' }, 0])
  assert.deepEqual(kid(n, 'action').style!.hover, { bg: c('accent'), color: c('accent-foreground') })
  assert.deepEqual(kid(n, 'input').style!.base!.padding, [4, 8, 4, 12])
})

test('placeholder, required, posts, addon text and button label apply and read back', () => {
  let s = inserted('start')
  for (const [k, v] of [['placeholder', 'host'], ['required', true], ['posts', 'subject'], ['addon', 'http://']] as const) s = set(s, k, v)
  assert.deepEqual([kid(s, 'input').props?.placeholder, kid(s, 'input').props?.required, kid(s, 'input').props?.post, kid(s, 'input').props?.name], ['host', true, 'subject', 'name'])
  assert.equal(readSettings(registry, s).posts, 'subject')
  const e = set(inserted('end'), 'action', 'Go')
  assert.equal(kid(e, 'action').props?.label, 'Go')
})

test('disabled fades the addon, the input and the button, not the group; invalid is the group\'s destructive border; false restores the node as inserted', () => {
  for (const look of ['start', 'end']) {
    const d = set(inserted(look), 'disabled', true)
    assert.equal(d.style!.base!.opacity, undefined)
    for (const k of d.children!) assert.equal(k.style!.base!.opacity, 0.5, `${look} ${k.id}`)
    assert.deepEqual(set(d, 'disabled', false), inserted(look), look)
    const i = set(inserted(look), 'invalid', true)
    assert.deepEqual(i.style!.base!.border, { width: 1, color: c('destructive') })
    assert.deepEqual(set(i, 'invalid', false), inserted(look), look)
  }
  assert.ok(isAsInserted(registry, set(inserted('start'), 'placeholder', 'Other')))
})

const LOOKS = ['start', 'end', 'icon', 'block-start', 'block-end', 'textarea']

test('block-start and block-end are columns: the addon over or under an input that leaves 12 px on its side; icon holds an icon; textarea holds a textarea', () => {
  const bs = inserted('block-start')
  assert.deepEqual([bs.kind, bs.style!.base!.height, bs.style!.base!.align], ['column', undefined, 'stretch'])
  assert.deepEqual(bs.children!.map((k) => k.kind), ['text', 'field'])
  assert.deepEqual([kid(bs, 'addon').style!.base!.padding, kid(bs, 'input').style!.base!.padding], [[10, 12, 6, 12], [4, 12, 12, 12]])
  const be = inserted('block-end')
  assert.deepEqual(be.children!.map((k) => k.kind), ['field', 'text'])
  assert.deepEqual([kid(be, 'addon').style!.base!.padding, kid(be, 'input').style!.base!.padding], [[6, 12, 10, 12], [12, 12, 4, 12]])
  const ic = inserted('icon')
  assert.deepEqual([ic.children![0].kind, ic.children![0].children![0].kind, ic.children![0].children![0].props?.name], ['row', 'icon', 'search'])
  assert.deepEqual(kid(ic, 'input').style!.base!.padding, [4, 12, 4, 8])
  const ta = inserted('textarea')
  assert.deepEqual([ta.kind, ta.style!.base!.height, ta.children!.map((k) => [k.kind, k.props?.name])], ['row', undefined, [['field', 'message']]])
  assert.deepEqual([kid(ta, 'input').style!.base!.minHeight, kid(ta, 'input').style!.base!.padding, kid(ta, 'input').style!.base!.bg], [{ n: 64, unit: 'px' }, [12, 12, 12, 12], TRANSPARENT])
})

test('disabled and invalid on every look restore the node as inserted; disabled fades the addon, the icon addon, the input and the button', () => {
  for (const look of LOOKS) {
    const d = set(inserted(look), 'disabled', true)
    assert.equal(d.style!.base!.opacity, undefined, look)
    assert.ok(d.children!.every((k) => k.style!.base!.opacity === 0.5), look)
    assert.deepEqual(set(d, 'disabled', false), inserted(look), look)
    assert.deepEqual(set(set(inserted(look), 'invalid', true), 'invalid', false), inserted(look), look)
  }
})

test('every look validates in a form and compiles; under centreMaxWidth the control has its minimum height, a clear fill and no border', () => {
  for (const look of LOOKS) {
    assert.deepEqual(validateSite(siteWith(inForm(inserted(look))), registry), [], look)
    const page = compilePage(siteWith(inForm(inserted(look)), true), 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    assert.match(page.css, look === 'textarea' ? /min-height:64px;padding:12px;background-color:#00000000;border:0/ : /min-height:34px;padding:[^;]*;background-color:#00000000;border:0/, look)
    assert.doesNotMatch(page.css, /overflow:clip/, look)
  }
})

test('tier: surface-safe with the form, field, row, text and button kinds (the icon look needs icon, the block looks column)', () => {
  const base = ['column', 'row', 'text', 'button', 'form', 'field']
  const profile = (kinds: string[]) => ({ kinds, blocks: ['shadcn.form', 'shadcn.input-group'], layout: 'desktop' as const, elements: 40, depth: 8 })
  for (const [look, kinds] of [['start', base], ['end', base], ['icon', [...base, 'icon']], ['block-start', base], ['block-end', base], ['textarea', base]] as const) {
    const made = createSurface({ registry, profile: profile([...kinds]), look: LOOK })
    assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
    const home = { page: 'home' }
    assert.ok(made.surface.apply([{ op: 'insertBlock', tree: home, parent: 'homeroot', index: 0, block: 'shadcn.form', look: 'signup', id: 'f1' } as never]).ok)
    const r = made.surface.apply([{ op: 'insertBlock', tree: home, parent: 'f1', index: 0, block: 'shadcn.input-group', look, id: 'g0' } as never])
    assert.ok(r.ok, `${look}: ${JSON.stringify(!r.ok && r.problems)}`)
  }
  const noIcon = createSurface({ registry, profile: profile(base), look: LOOK })
  assert.ok(noIcon.ok)
  assert.ok(noIcon.surface.apply([{ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.form', look: 'signup', id: 'f1' } as never]).ok)
  assert.ok(!noIcon.surface.apply([{ op: 'insertBlock', tree: { page: 'home' }, parent: 'f1', index: 0, block: 'shadcn.input-group', look: 'icon', id: 'g0' } as never]).ok)
})

test('the guide is at most 500 characters and says the group takes its ring and the addon does not focus the input', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.input-group')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/takes its ring while anything in it has focus/.test(g) && /does not focus the input/.test(g) && !/centreMaxWidth/.test(g))
})
