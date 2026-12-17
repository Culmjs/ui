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

const inserted = (id = 'cb1'): Node => {
  const r = insertBlock(registry, 'shadcn.checkbox', 'default', id)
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
const siteWith = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [n]
  return site
}

test('the default is a core tick box: 12.8 px on its row so the box is size-4 (16 px), FieldLabel type, primary as its accent', () => {
  const n = inserted()
  assert.deepEqual([n.kind, n.name, n.slot, n.props?.input, n.props?.label], ['field', 'Checkbox', {}, 'checkbox', 'I agree'])
  assert.deepEqual(n.style, { base: { size: 12.8, lineHeight: 1.375, weight: 500, input: { color: c('primary') } } })
})

test('disabled is the 50% opacity of shadcn\'s disabled:opacity-50, and reads back; invalid writes a destructive edge and the accent, and undoes both', () => {
  let n = set(inserted(), 'disabled', true)
  assert.equal(n.style!.base!.opacity, 0.5)
  assert.equal(readSettings(registry, n).disabled, true)
  n = set(n, 'disabled', false)
  assert.equal(n.style!.base!.opacity, undefined)
  assert.ok(isAsInserted(registry, n))
  n = set(inserted(), 'invalid', true)
  assert.deepEqual(n.style!.base!.input, { color: c('primary'), border: c('destructive') })
  assert.equal(readSettings(registry, n).invalid, true)
  n = set(n, 'invalid', false)
  assert.deepEqual(n.style!.base!.input, { color: c('primary') })
  assert.ok(isAsInserted(registry, n))
})

test('it validates in a form, compiles to a checkbox input of 1.25em with the accent colour, and takes the row\'s font size', () => {
  const n = set(set(inserted(), 'required', true), 'label', 'Accept')
  assert.deepEqual(validateSite(siteWith(inForm(n)), registry), [])
  const page = compilePage(siteWith(inForm(n)), 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  assert.match(page.html, /<input[^>]*type="checkbox"/)
  assert.match(page.css, /width:1\.25em;height:1\.25em/)
  assert.match(page.css, /accent-color:var\(--s-c-shadcn-primary\)/)
  assert.match(page.css, /font-size:12\.8px/)
})

test('Tier: site only: a surface with form and field refuses it (surface.control)', () => {
  const made = createSurface({ registry, profile: { kinds: ['column', 'row', 'text', 'button', 'form', 'field'], blocks: ['shadcn.form', 'shadcn.checkbox'], layout: 'desktop', elements: 40, depth: 8 }, look: LOOK })
  assert.ok(made.ok)
  const home = { page: 'home' }
  const a = made.surface.apply([{ op: 'insertBlock', tree: home, parent: 'homeroot', index: 0, block: 'shadcn.form', look: 'signup', id: 'f1' } as never])
  assert.ok(a.ok)
  const r = made.surface.apply([{ op: 'insertBlock', tree: home, parent: 'f1', index: 0, block: 'shadcn.checkbox', look: 'default', id: 'c1' } as never])
  assert.ok(!r.ok && r.problems.every((p) => p.code === 'POLICY_VIOLATION' && p.rule === 'surface.control'))
})

test('invalid=true on checkbox, radio-group and switch turns the label destructive', () => {
  for (const id of ['shadcn.checkbox', 'shadcn.radio-group', 'shadcn.switch']) {
    const r = insertBlock(registry, id, 'default', 'x1')
    assert.ok(r.ok, id)
    const on = applySetting(registry, r.root, 'invalid', true)
    assert.ok(on.ok, id)
    assert.deepEqual(on.root.style!.base!.color, c('destructive'), id)
    const off = applySetting(registry, on.root, 'invalid', false)
    assert.ok(off.ok, id)
    assert.equal(off.root.style!.base!.color, undefined, id)
    assert.ok(isAsInserted(registry, off.root), id)
    const page = compilePage(siteWith(inForm(on.root)), 'home', { registry })
    assert.ok(page.ok, id)
    assert.match(page.css, /color:var\(--s-c-shadcn-destructive\)/, id)
  }
})
