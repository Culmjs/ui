import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { c, DESTRUCTIVE_TINT, TRANSPARENT } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (id = 's1'): Node => {
  const r = insertBlock(registry, 'shadcn.native-select', 'default', id)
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
const px = (n: number) => ({ n, unit: 'px' })

test('the default is a named select field: at least 36 px tall, py-2 pl-3 pr-9, rounded-md, border-input, shadow-xs, three options', () => {
  const n = inserted()
  assert.deepEqual([n.kind, n.name, n.props?.input, n.props?.name, n.props?.icon], ['field', 'Select', 'select', 'subject', 'chevron-down'])
  assert.deepEqual(n.style!.base, { gap: 12, size: 14, lineHeight: 1.375, weight: 500, minHeight: px(36), input: { size: 14 }, padding: [7.375, 36, 7.375, 12], border: { width: 1, color: c('input') }, radius: 8, bg: TRANSPARENT, shadow: { style: 'shadcn-shadow-xs' }, transition: { what: 'all', ms: 150, ease: 'smooth' }, appearance: 'none', mark: { color: { style: 'shadcn-muted-foreground', alpha: 0.5 }, size: 16 } }) // the chevron is core's select icon: New York's at opacity-50 as a colour alpha
  assert.deepEqual(n.style!.dark, { bg: c('input-30') })
  // the padding gives way to the label's line (19.25 px, 22 px at the phone's 16 px floor) so that the box is 36 px at every width
  assert.deepEqual(n.style!.phone, { padding: [6, 36, 6, 12] })
  assert.deepEqual(n.style!.focus, { borderColor: c('ring'), outline: 'none', shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: c('ring-50') }, { style: 'shadcn-shadow-xs' }] })
  assert.equal((n.props?.options as unknown[]).length, 3)
})

test('size sm is h-8 py-1 (32 px, 4 px) and default restores the node as inserted', () => {
  const sm = set(inserted(), 'size', 'sm')
  assert.deepEqual([sm.style!.base!.minHeight, sm.style!.base!.padding], [px(32), [4, 36, 4, 12]])
  assert.equal(readSettings(registry, sm).size, 'sm')
  assert.deepEqual(set(sm, 'size', 'default'), inserted())
})

test('disabled draws opacity 0.5; invalid writes the destructive border and ring; false restores the node as inserted', () => {
  const d = set(inserted(), 'disabled', true)
  assert.equal(d.style!.base!.opacity, 0.5)
  assert.deepEqual(set(d, 'disabled', false), inserted())
  const i = set(inserted(), 'invalid', true)
  assert.deepEqual(i.style!.base!.border, { width: 1, color: c('destructive') })
  assert.deepEqual(i.style!.focus!.shadow, [{ x: 0, y: 0, blur: 0, spread: 3, color: DESTRUCTIVE_TINT[20].light }, { style: 'shadcn-shadow-xs' }])
  assert.deepEqual(set(i, 'invalid', false), inserted())
  assert.ok(isAsInserted(registry, set(inserted(), 'label', 'Other')))
})

test('it compiles to a <select> with its options, 36 px under centreMaxWidth', () => {
  const page = compilePage(siteWith(inForm(set(inserted(), 'placeholder', 'Pick one')), true), 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  assert.match(page.html, /<select[^>]*name="subject"/)
  assert.match(page.html, /Pick one/)
  assert.match(page.css, /min-height:36px;padding:7.375px 36px 7.375px 12px/)
  assert.deepEqual(validateSite(siteWith(inForm(inserted())), registry), [])
})
