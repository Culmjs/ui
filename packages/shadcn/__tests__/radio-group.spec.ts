import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { c } from '../src/palette.ts'
import { LOOK } from './fixture.ts'
import { radioGroupKit } from '../src/blocks/radio-group.ts'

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

test('the default is a core radio group drawn from its own style: 16 px circles, a primary dot of 8 px, gap-3 between the options', () => {
  const n = inserted()
  assert.deepEqual([n.kind, n.name, n.slot, n.props?.input], ['field', 'Radio group', {}, 'radio'])
  const b = n.style!.base!
  assert.deepEqual([b.appearance, b.gap, b.size, b.lineHeight, b.weight], ['none', 12, 14, 1, 500])
  assert.deepEqual(b.input, { radius: 999, border: c('input'), width: 16, height: 16, bg: '#00000000' })
  assert.deepEqual(b.mark, { color: c('primary'), size: 8 })
  assert.equal((n.props?.options as unknown[]).length, 3)
})

test('the label stands off the first option by the style\'s FieldLegend gap (mb-3, nova mb-1.5), and a blank label leaves no space', () => {
  for (const [style, gap] of [['new-york', 12], ['nova', 6], ['rhea', 12]] as const) {
    const r = createRegistry()
    r.use({ ...ui, blocks: [radioGroupKit(style)], allow: [] })
    const i = insertBlock(r, 'shadcn.radio-group', 'default', 'rg1')
    assert.ok(i.ok)
    assert.deepEqual(i.root.style!.base!.padding, [gap, 0, 0, 0], style)
    const blank = applySetting(r, i.root, 'label', '')
    assert.ok(blank.ok)
    assert.equal(blank.root.style!.base!.padding, undefined, style)
    const named = applySetting(r, blank.root, 'label', 'Plan')
    assert.ok(named.ok)
    assert.deepEqual([named.root.props!.label, named.root.style!.base!.padding], ['Plan', [gap, 0, 0, 0]], style)
  }
})

test('disabled, the option it starts on and invalid round trip', () => {
  let n = set(inserted(), 'disabled', true)
  assert.equal(n.props!.disabled, true)
  assert.equal(readSettings(registry, n).disabled, true)
  n = set(n, 'disabled', false)
  assert.ok(isAsInserted(registry, n))
  n = set(inserted(), 'value', 'two')
  assert.equal(readSettings(registry, n).value, 'two')
  n = set(n, 'value', '')
  assert.ok(isAsInserted(registry, n))
  n = set(inserted(), 'invalid', true)
  assert.deepEqual(n.style!.base!.input!.border, c('destructive'))
  n = set(n, 'invalid', false)
  assert.ok(isAsInserted(registry, n))
})

test('it validates in a form and compiles to three drawn radios of 16 px, the chosen one checked, 12 px apart', () => {
  const n = set(set(inserted(), 'label', 'Plan'), 'value', 'two')
  assert.deepEqual(validateSite(siteWith(n), registry), [])
  const page = compilePage(siteWith(n), 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  assert.equal(page.html.match(/type="radio"/g)?.length, 3)
  assert.match(page.html, /value="two"[^>]*checked=""|checked=""[^>]*value="two"/)
  assert.match(page.css, /appearance:none/)
  assert.match(page.css, /width:16px;height:16px/)
  assert.match(page.css, /gap:12px/)
})
