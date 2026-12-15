import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { c } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (id = 'rg1'): Node => {
  const r = insertBlock(registry, 'shadcn.radio-group', 'default', id)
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
  const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
  assert.ok(f.ok)
  f.root.children = [n]
  site.pages[0].root.children = [f.root]
  return site
}

test('the default is a core radio group with the checkbox\'s tick style: 12.8 px on its row so each radio is size-4, primary as its accent', () => {
  const n = inserted()
  assert.deepEqual([n.kind, n.name, n.slot, n.props?.input], ['field', 'Radio group', {}, 'radio'])
  assert.deepEqual(n.style, { base: { size: 12.8, lineHeight: 1.375, weight: 500, input: { color: c('primary') } } })
  assert.equal((n.props?.options as unknown[]).length, 3)
})

test('disabled and invalid round trip: opacity 50% and the destructive edge are written and undone', () => {
  let n = set(inserted(), 'disabled', true)
  assert.equal(n.style!.base!.opacity, 0.5)
  assert.equal(readSettings(registry, n).disabled, true)
  n = set(n, 'disabled', false)
  assert.ok(isAsInserted(registry, n))
  n = set(inserted(), 'invalid', true)
  assert.deepEqual(n.style!.base!.input, { color: c('primary'), border: c('destructive') })
  n = set(n, 'invalid', false)
  assert.ok(isAsInserted(registry, n))
})

test('it validates in a form and compiles to three radios of 1.25em with the accent colour', () => {
  const n = set(inserted(), 'label', 'Plan')
  assert.deepEqual(validateSite(siteWith(n), registry), [])
  const page = compilePage(siteWith(n), 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  assert.equal(page.html.match(/type="radio"/g)?.length, 3)
  assert.match(page.css, /width:1\.25em;height:1\.25em/)
  assert.match(page.css, /accent-color:var\(--s-c-shadcn-primary\)/)
})
