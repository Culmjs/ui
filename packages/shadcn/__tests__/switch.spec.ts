import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { c } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (): Node => {
  const r = insertBlock(registry, 'shadcn.switch', 'default', 'sw1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: boolean | string) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}

test('the default is core\'s checkbox row on the tick style: a switch is not drawn, so it is the same node as shadcn.checkbox but for its words', () => {
  const n = inserted()
  assert.deepEqual([n.kind, n.name, n.props?.input, n.props?.label], ['field', 'Switch', 'checkbox', 'Airplane mode'])
  assert.deepEqual(n.style, { base: { size: 12.8, lineHeight: 1.375, weight: 500, input: { color: c('primary') } } })
})

test('disabled and invalid round trip', () => {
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

test('it compiles in a form to one native checkbox of 1.25em that posts', () => {
  const site = emptySite('Ada', LOOK)
  const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
  assert.ok(f.ok)
  f.root.children = [inserted()]
  site.pages[0].root.children = [f.root]
  const page = compilePage(site, 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  assert.equal(page.html.match(/type="checkbox"/g)?.length, 1)
  assert.match(page.html, /Airplane mode/)
  assert.match(page.css, /width:1\.25em;height:1\.25em/)
})
