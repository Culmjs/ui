import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, validateSite, walk } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { itemsOf } from '../src/blocks/select.ts'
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
const nodes = (root: Node) => { const out: Node[] = []; walk(root, (n) => { out.push(n) }); return out }
const node = (root: Node, id: string) => nodes(root).find((n) => n.id === `s1.${id}`)
const words = (root: Node, id: string) => JSON.stringify(node(root, id)!.props)
const compiled = (n: Node, form = false) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [form ? { id: 'fm1', kind: 'form', name: 'Form', slot: {}, props: { formId: 'order' }, children: [{ id: 'wrap', kind: 'column', name: 'Wrap', slot: {}, children: [n] }] } : n]
  assert.deepEqual(validateSite(site, registry), [])
  const out = compilePage(site, 'home', { registry })
  assert.ok(out.ok, out.ok ? '' : JSON.stringify(out.problems))
  return out.html
}

test('items: one a line, "# Group" and "value = Words"; a value is a slug and never twice', () => {
  assert.deepEqual(itemsOf('# Fruit\nApple\nApple\n\nb = Banana split'), [
    { value: 'apple', label: 'Apple', group: 'Fruit' },
    { value: 'apple-2', label: 'Apple', group: 'Fruit' },
    { value: 'b', label: 'Banana split', group: 'Fruit' },
  ])
})

test('a line "---" starts a ruled group; a long label is cut only for the field; Chosen takes the words', () => {
  assert.deepEqual(itemsOf('A\n---\nB').map((r) => r.rule ?? false), [false, true])
  const long = 'x'.repeat(100)
  assert.equal(itemsOf(long)[0]!.label, long)
  let n = set(set(make(), 'items', `Banana\n${long}`), 'value', 'Banana')
  assert.match(words(n, 'chosen'), /Banana/)
  n = set(n, 'name', 'fruit')
  assert.equal((node(n, 'field')!.props as { value?: string }).value, 'banana')
  compiled(n, true)
})

test('an owner changes the items, the value, the label and the words', () => {
  let n = set(make(), 'items', '# Zones\nUTC\nCET')
  n = set(set(set(n, 'value', 'cet'), 'label', 'Zone'), 'placeholder', 'Pick one')
  assert.equal(nodes(n).filter((x) => /\.r\d+$/.test(x.id!)).length, 2, 'two items; new-york has no blank one')
  assert.match(words(n, 'chosen'), /CET/)
  assert.match(words(n, 'lb'), /Zone/)
  assert.match(words(n, 'g0l'), /Zones/)
  assert.match(words(n, 'ph'), /Pick one/)
  compiled(n)
})

test('without a name nothing is posted; with one the trigger is a real select that is', () => {
  for (const look of ['default', 'popper', 'groups', 'scrollable', 'rtl']) assert.ok(!/<select|<input/.test(compiled(make(look))), look)
  const html = compiled(set(set(set(make(), 'name', 'fruit'), 'value', 'apple'), 'required', true), true)
  assert.match(html, /<select[^>]*name="fruit"[^>]*required|<select[^>]*required[^>]*name="fruit"/)
  assert.match(html, /<option value="apple" selected/)
})

test('invalid shows the error, disabled disables the button', () => {
  const bad = set(make(), 'invalid', true)
  assert.equal((node(bad, 'err')!.style as { base: { hidden?: boolean } }).base.hidden, undefined)
  assert.equal((node(make(), 'err')!.style as { base: { hidden?: boolean } }).base.hidden, true)
  assert.equal((node(set(make(), 'disabled', true), 'btn')!.props as { disabled?: boolean }).disabled, true)
})

for (const gap of [
  'select-field-text: with a name the words are 16 px on a phone (core\'s floor)',
  'select-field-rtl: with a name a right-to-left select on a left-to-right page turns only when the module starts',
  'select-field-50: core takes at most 50 options, so a select with a name holds at most 50 items (the build refuses more)',
  'select-popper-flip: a popper put above the trigger still slides in from above',
  'select-dialog: the press behind the list is not measured beside a live shadcn dialog',
]) test.todo(`gap ${gap}`)

test('gap select-edited-allows: a setting writes the block again, so it is no longer as inserted', () => {
  assert.equal(isAsInserted(registry, set(make(), 'value', 'apple')), false)
})
