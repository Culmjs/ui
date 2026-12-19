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

test('the default is a drawn box: appearance none, 16 px, the check in primary-foreground at 14 px, the words FieldLabel type', () => {
  const n = inserted()
  assert.deepEqual([n.kind, n.name, n.slot, n.props?.input, n.props?.label], ['field', 'Checkbox', {}, 'checkbox', 'I agree'])
  const b = n.style!.base!
  assert.deepEqual([b.appearance, b.size, b.lineHeight, b.weight], ['none', 14, 1, 500])
  assert.deepEqual(b.input, { radius: 4, border: c('input'), width: 16, height: 16, bg: '#00000000' })
  assert.deepEqual(b.mark, { color: c('primary-foreground'), size: 14 })
  assert.deepEqual(n.style!.checked!.input, { bg: c('primary'), border: c('primary') })
  assert.equal(n.style!.disabled!.opacity, 0.5)
})

test('disabled and checked are the field\'s own props (core 1.x), and read back; invalid writes a destructive edge and undoes it', () => {
  let n = set(inserted(), 'disabled', true)
  assert.equal(n.props!.disabled, true)
  assert.equal(readSettings(registry, n).disabled, true)
  n = set(n, 'disabled', false)
  assert.ok(isAsInserted(registry, n))
  n = set(inserted(), 'checked', true)
  assert.equal(readSettings(registry, n).checked, true)
  n = set(inserted(), 'invalid', true)
  assert.deepEqual(n.style!.base!.input!.border, c('destructive'))
  assert.deepEqual(n.style!.focus!.input!.border, c('destructive'))
  assert.equal(readSettings(registry, n).invalid, true)
  n = set(n, 'invalid', false)
  assert.ok(isAsInserted(registry, n))
})

test('it validates in a form and compiles to a drawn checkbox input of 16 px that starts checked and disabled when the props say so', () => {
  const n = set(set(set(set(inserted(), 'required', true), 'label', 'Accept'), 'checked', true), 'disabled', true)
  assert.deepEqual(validateSite(siteWith(inForm(n)), registry), [])
  const page = compilePage(siteWith(inForm(n)), 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  assert.match(page.html, /<input[^>]*type="checkbox"/)
  assert.match(page.html, /<input[^>]*checked=""/)
  assert.match(page.html, /<input[^>]*disabled=""/)
  assert.match(page.css, /appearance:none/)
  assert.match(page.css, /width:16px;height:16px/)
  assert.match(page.css, /--s-mk:14px/)
  assert.match(page.css, /:where\(:has\(:disabled\)\)\{opacity:0\.5\}/)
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
