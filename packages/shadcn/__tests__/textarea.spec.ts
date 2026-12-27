import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { c, DESTRUCTIVE_TINT, TRANSPARENT } from '../src/palette.ts'
import { LOOK } from './fixture.ts'
import { textControlValues } from '../src/styles/text-control.ts'
import { TRANSITIONS } from '../../../node_modules/@culmjs/core/dist/style/decl.js'

const registry = createRegistry()
registry.use(ui)

const inserted = (id = 'ta1'): Node => {
  const r = insertBlock(registry, 'shadcn.textarea', 'default', id)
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

test('the default is a named field that posts as message: at least 64 px tall, px-3 py-2, rounded-md, border-input, shadow-xs', () => {
  const n = inserted()
  assert.deepEqual([n.kind, n.name, n.slot, n.props?.name], ['field', 'Textarea', {}, 'message'])
  assert.deepEqual(n.style!.base, { gap: 12, size: 14, lineHeight: 1.375, weight: 500, minHeight: { n: 64, unit: 'px' }, input: { size: 14 }, placeholder: c('muted-foreground'), padding: [8, 12, 8, 12], border: { width: 1, color: c('input') }, radius: 8, bg: TRANSPARENT, shadow: { style: 'shadcn-shadow-xs' }, transition: { what: 'all', ms: 150, ease: 'smooth' } })
  assert.deepEqual(n.style!.dark, { bg: c('input-30') })
  assert.deepEqual(n.style!.focus, { borderColor: c('ring'), outline: 'none', shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: c('ring-50') }, { style: 'shadcn-shadow-xs' }] })
})

test('it compiles to a <textarea> in a form, and its settings apply and read back', () => {
  let n = inserted()
  for (const [k, v] of [['label', 'Notes'], ['placeholder', 'Tell us'], ['required', true]] as const) n = set(n, k, v)
  assert.deepEqual([n.props?.label, n.props?.placeholder, n.props?.required], ['Notes', 'Tell us', true])
  assert.deepEqual([readSettings(registry, n).label, readSettings(registry, n).required], ['Notes', true])
  assert.deepEqual(validateSite(siteWith(inForm(n)), registry), [])
  const page = compilePage(siteWith(inForm(n), true), 'home', { registry })
  assert.ok(page.ok)
  assert.match(page.html, /<textarea[^>]*name="message"/)
  assert.match(page.css, /min-height:64px;padding:8px 12px/)
})

test('disabled draws opacity 0.5; invalid writes the destructive border and ring (destructive/20); false restores the node as inserted', () => {
  const d = set(inserted(), 'disabled', true)
  assert.equal(d.style!.base!.opacity, 0.5)
  assert.deepEqual(set(d, 'disabled', false), inserted())
  const i = set(inserted(), 'invalid', true)
  assert.deepEqual(i.style!.base!.border, { width: 1, color: c('destructive') })
  assert.deepEqual(i.style!.focus!.shadow, [{ x: 0, y: 0, blur: 0, spread: 3, color: DESTRUCTIVE_TINT[20].light }, { style: 'shadcn-shadow-xs' }])
  assert.deepEqual(set(i, 'invalid', false), inserted())
  assert.ok(isAsInserted(registry, set(inserted(), 'placeholder', 'Other')))
})

test('two textareas in one form may share the posted name message',  () => {
  const f = inForm(inserted('ta1'))
  f.children!.push(inserted('ta2'))
  assert.deepEqual(validateSite(siteWith(f), registry), [])
})

test('tier: surface-safe with the form and field kinds', () => {
  const profile = { kinds: ['column', 'row', 'button', 'form', 'field'], blocks: ['shadcn.form', 'shadcn.textarea'], layout: 'desktop' as const, elements: 40, depth: 8 }
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  const home = { page: 'home' }
  assert.ok(made.surface.apply([{ op: 'insertBlock', tree: home, parent: 'homeroot', index: 0, block: 'shadcn.form', look: 'signup', id: 'f1' } as never]).ok)
  const r = made.surface.apply([{ op: 'insertBlock', tree: home, parent: 'f1', index: 0, block: 'shadcn.textarea', look: 'default', id: 'f2' } as never])
  assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
})

test('the guide is at most 500 characters and names the minimum height, the three rows and the posted name', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.textarea')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/three rows/.test(g) && /posts as message/.test(g))
})

// gap textarea-transition-all: shadcn's text controls are `transition-[color,box-shadow]`; core's `colour` has no box-shadow, so New York and Rhea take `all` to keep the ring's fade, and with it Rhea's font size eases
// when the window crosses 768 px. Fails when core can name the shadow: then the transition is shadcn's.
test('gap textarea-transition-all: no core transition takes colour and box-shadow alone', () => {
  assert.deepEqual(Object.values(TRANSITIONS).filter((v) => v.includes('box-shadow')), [])
  assert.equal(textControlValues.rhea.transition.what, 'all')
})
