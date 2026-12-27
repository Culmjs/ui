import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { c, DESTRUCTIVE_TINT, TRANSPARENT } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (id = 'in1'): Node => {
  const r = insertBlock(registry, 'shadcn.input', 'default', id)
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

test('the default is a named field: at least 36 px tall, px-3 py-1, rounded-md, border-input, shadow-xs, a clear fill (dark: input/30)', () => {
  const n = inserted()
  assert.deepEqual([n.kind, n.name, n.slot, n.props?.input], ['field', 'Input', {}, 'text'])
  assert.deepEqual(n.style!.base, { gap: 12, size: 14, lineHeight: 1.375, weight: 500, minHeight: px(36), input: { size: 14 }, placeholder: c('muted-foreground'), padding: [4, 12, 4, 12], border: { width: 1, color: c('input') }, radius: 8, bg: TRANSPARENT, shadow: { style: 'shadcn-shadow-xs' }, transition: { what: 'all', ms: 150, ease: 'smooth' } })
  assert.deepEqual(n.style!.dark, { bg: c('input-30') })
})

test('focus-visible is a 3 px ring-ring/50 shadow layer after the xs shadow and the ring border; the user-invalid layer is the destructive border', () => {
  const n = inserted()
  assert.deepEqual(n.style!.focus, { borderColor: c('ring'), outline: 'none', shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: c('ring-50') }, { style: 'shadcn-shadow-xs' }] })
  assert.deepEqual(n.style!.invalid, { borderColor: c('destructive') })
})

test('type applies, reads back and compiles to its input type; every type validates in a form', () => {
  for (const t of ['text', 'email', 'password', 'search', 'number', 'date']) {
    const n = set(inserted(), 'type', t)
    assert.equal(n.props?.input, t)
    assert.equal(readSettings(registry, n).type, t)
    assert.deepEqual(validateSite(siteWith(inForm(n)), registry), [], t)
  }
  const page = compilePage(siteWith(inForm(set(inserted(), 'type', 'number'))), 'home', { registry })
  assert.ok(page.ok)
  assert.match(page.html, /<input[^>]*type="number"/)
})

test('label, placeholder, required and posts apply and read back', () => {
  let n = inserted()
  for (const [k, v] of [['label', 'Guests'], ['placeholder', '2'], ['required', true], ['posts', 'subject']] as const) n = set(n, k, v)
  assert.deepEqual([n.props?.label, n.props?.placeholder, n.props?.required, n.props?.post, n.props?.name], ['Guests', '2', true, 'subject', 'name'])
  assert.equal(readSettings(registry, n).posts, 'subject')
})

test('disabled draws opacity 0.5 and false clears it; invalid writes the destructive border and ring (destructive/20) and false restores the node as inserted', () => {
  const d = set(inserted(), 'disabled', true)
  assert.equal(d.style!.base!.opacity, 0.5)
  assert.equal(readSettings(registry, d).disabled, true)
  assert.deepEqual(set(d, 'disabled', false), inserted())
  const i = set(inserted(), 'invalid', true)
  assert.deepEqual(i.style!.base!.border, { width: 1, color: c('destructive') })
  assert.deepEqual(i.style!.focus, { borderColor: c('destructive'), outline: 'none', shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: DESTRUCTIVE_TINT[20].light }, { style: 'shadcn-shadow-xs' }] })
  assert.equal(readSettings(registry, i).invalid, true)
  assert.deepEqual(set(i, 'invalid', false), inserted())
  assert.ok(isAsInserted(registry, set(inserted(), 'placeholder', 'Other')))
})

// core beta10 (CHANGELOG: a field's size keys reach its control with or without centreMaxWidth) closes the old split
test('the minimum height and padding reach the <input> (36 px, 4 px 12 px) with and without centreMaxWidth', () => {
  const css = (centre: boolean) => {
    const page = compilePage(siteWith(inForm(inserted()), centre), 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    const cls = /<input name="name" class="(\w+)(?: \w+)?"/.exec(page.html)![1]
    return page.css.split('}').filter((r) => r.startsWith(`.${cls}{`) || r.startsWith(`.${cls}:`)).join('}')
  }
  assert.match(css(true), /min-height:36px;padding:4px 12px;background-color:#00000000/)
  assert.match(css(false), /min-height:36px;padding:4px 12px;background-color:#00000000/)
})

test('tier: surface-safe with the form and field kinds; a bound makes it site-only (surface.control, covered by field.spec)', () => {
  const profile = { kinds: ['column', 'row', 'button', 'form', 'field'], blocks: ['shadcn.form', 'shadcn.input'], layout: 'desktop' as const, elements: 40, depth: 8 }
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  const home = { page: 'home' }
  assert.ok(made.surface.apply([{ op: 'insertBlock', tree: home, parent: 'homeroot', index: 0, block: 'shadcn.form', look: 'signup', id: 'f1' } as never]).ok)
  const r = made.surface.apply([{ op: 'insertBlock', tree: home, parent: 'f1', index: 0, block: 'shadcn.input', look: 'default', id: 'f2' } as never])
  assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
})

test('the guide is at most 500 characters and says the disabled and invalid settings draw the look only', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.input')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/disabled and invalid/.test(g) && !/centreMaxWidth/.test(g))
})
