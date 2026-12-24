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

test('the default is core\'s switch: a track of its own style, 16 px so that 2em x 1.15em is shadcn\'s 32 x 18.4, the thumb 16 px', () => {
  const n = inserted()
  assert.deepEqual([n.kind, n.name, n.props?.input, n.props?.label], ['field', 'Switch', 'switch', 'Airplane mode'])
  const b = n.style!.base!
  assert.deepEqual([b.size, b.lineHeight, b.weight], [16, 1, 500])
  assert.deepEqual(b.input, { bg: c('input'), border: '#00000000', radius: 999 })
  assert.deepEqual(b.mark, { color: '#fffffff9', size: 16 })
  assert.deepEqual(n.style!.checked!.mark, { color: c('background') })
  assert.deepEqual(n.style!.checked!.input, { bg: c('primary') })
})

test('disabled, checked, size and invalid round trip', () => {
  let n = set(inserted(), 'disabled', true)
  assert.equal(n.props!.disabled, true)
  assert.equal(readSettings(registry, n).disabled, true)
  n = set(n, 'disabled', false)
  assert.ok(isAsInserted(registry, n))
  n = set(inserted(), 'checked', true)
  assert.equal(readSettings(registry, n).checked, true)
  n = set(inserted(), 'size', 'sm')
  assert.deepEqual([n.style!.base!.input!.width, n.style!.base!.input!.height, n.style!.base!.mark!.size], [24, 14, 12])
  assert.equal(readSettings(registry, n).size, 'sm')
  n = set(n, 'size', 'default')
  assert.ok(isAsInserted(registry, n))
  // new-york's switch has no aria-invalid classes (switch.tsx): invalid turns the label destructive and leaves the track as it is
  n = set(inserted(), 'invalid', true)
  assert.deepEqual([n.style!.base!.color, n.style!.base!.input!.border], [c('destructive'), '#00000000'])
  n = set(n, 'invalid', false)
  assert.ok(isAsInserted(registry, n))
  // a small invalid switch keeps both, and each undoes alone
  n = set(set(inserted(), 'size', 'sm'), 'invalid', true)
  assert.deepEqual([n.style!.base!.input!.width, n.style!.base!.color], [24, c('destructive')])
  n = set(n, 'size', 'default')
  assert.deepEqual([n.style!.base!.input!.width, n.style!.base!.color], [undefined, c('destructive')])
})

test('it compiles in a form to one switch input that posts, starts on when checked, and slides its thumb', () => {
  const site = emptySite('Ada', LOOK)
  const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
  assert.ok(f.ok)
  f.root.children = [set(inserted(), 'checked', true)]
  site.pages[0].root.children = [f.root]
  const page = compilePage(site, 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  assert.match(page.html, /<input[^>]*role="switch"[^>]*type="checkbox"|<input[^>]*type="checkbox"[^>]*role="switch"/)
  assert.match(page.html, /checked=""/)
  assert.match(page.html, /Airplane mode/)
  assert.match(page.css, /width:2em;height:1\.15em/)
  assert.match(page.css, /margin-inline-start:calc\(100% - var\(--s-mz\)\)/)
  assert.match(page.css, /::before\{transition-property:all;transition-duration:150ms/)
})
