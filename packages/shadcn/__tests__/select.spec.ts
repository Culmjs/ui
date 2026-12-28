import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, validateSite, walk } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)
const make = (look = 'default') => {
  const r = insertBlock(registry, 'shadcn.select', look, 's1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const node = (root: Node, id: string) => { let out: Node | undefined; walk(root, (n) => { if (n.id === `s1.${id}`) out = n }); return out! }
const style = (root: Node, id: string) => node(root, id).style as { base: Record<string, any>; open?: object; when?: { state: string; is: string; decl: Record<string, any> }[] }
const compiled = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [n]
  assert.deepEqual(validateSite(site, registry), [])
  const out = compilePage(site, 'home', { registry })
  assert.ok(out.ok)
  return out.html
}

test('the list is moved up by where the chosen item sits in it: one `when` layer for each item', () => {
  const at = style(make(), 'panel').when!.map((w) => [w.is, w.decl.move.y.n])
  // the trigger is 36 px, an item 32, the panel's border, padding and label 33: item n's top is 65 + 32 n (the placeholder is no item in new-york)
  assert.deepEqual(at, [['apple', -67], ['banana', -99], ['blueberry', -131], ['grapes', -163], ['pineapple', -195]])
  assert.equal(style(make(), 'list').when!.length, 5)
})

test('size, position and width write the place again; popper and a list over 16 items have no `when`', () => {
  assert.equal(style(set(make(), 'size', 'sm'), 'panel').when![0]!.decl.move.y.n, -65)
  const popper = set(make(), 'position', 'popper')
  assert.equal(style(popper, 'panel').when, undefined)
  assert.equal(style(popper, 'list').base.anchor.gap, 4)
  assert.deepEqual(style(set(popper, 'position', 'aligned'), 'panel'), style(make(), 'panel'))
  assert.equal(style(set(popper, 'size', 'sm'), 'panel').when, undefined)
  assert.equal(style(set(make(), 'width', 100), 'list').base.width.n, 144)
  const long = make('scrollable')
  assert.equal(style(long, 'panel').when, undefined)
  assert.equal(style(set(long, 'position', 'aligned'), 'panel').when, undefined)
})

test('value, placeholder and label', () => {
  const chosen = set(make('groups'), 'value', 'carrot')
  assert.deepEqual(chosen.state!.map((s) => s.initial), ['none', 'carrot'])
  assert.ok(compiled(set(set(chosen, 'placeholder', 'Pick one'), 'label', 'Food')).includes('Pick one'))
})

test('every look compiles; it posts nothing (gap select-no-post: no field, no select, no name)', () => {
  for (const look of ['default', 'popper', 'groups', 'scrollable']) {
    const html = compiled(make(look))
    assert.ok(!/<select|<input|\sname="s1/.test(html), look)
  }
})

for (const gap of [
  'select-no-post: a choice sets no field, a form posts nothing of it; needs a script, planned',
  'select-no-typeahead: a letter does not move to the item that starts with it',
  'select-open-keys: no item is focused on open, and ArrowDown on the closed trigger opens nothing',
  'select-name-value: the trigger button is named by the placeholder, not by the chosen value',
  'select-scroll-arrows: a long list has a scrollbar, not shadcn\'s up and down arrows',
  'select-rtl-page: on a right-to-left page core mirrors no padding or inset: the check stays at the right, the rtl look is for a left-to-right page',
  'select-align-long: over 16 items the list opens under the trigger',
  'select-align-top: near the window\'s top the part of the list above the trigger runs out of the window',
  'contrast-disabled-select: a disabled select\'s placeholder is 1.9:1, shadcn\'s own; no allow entry lowers the 3:1 floor',
]) test.todo(`gap ${gap}`)

test('gap select-edited-allows: a setting written by a function leaves the block not as inserted; a switch does not', () => {
  assert.equal(isAsInserted(registry, set(make(), 'disabled', true)), true)
  assert.equal(isAsInserted(registry, set(make(), 'value', 'apple')), false)
})
