import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const make = (block: string, look = 'default', id = 'c1'): Node => {
  const r = insertBlock(registry, block, look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: string) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const site = (n: Node) => {
  const f = make('shadcn.form', 'signup', 'f1')
  f.children = [n]
  const s = emptySite('Ada', LOOK)
  s.pages[0].root.children = [f]
  return s
}
const html = (n: Node) => {
  const page = compilePage(site(n), 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  return page.html
}
const NAMES = ['name', 'email', 'subject', 'message']
// the field the setting writes to: the root, or the input of an input group
const control = (n: Node): Node => (n.kind === 'field' ? n : n.children!.find((k) => k.id.endsWith('input'))!)

test('posts writes props.post; the role stays: an input stays an input and a textarea stays a textarea', () => {
  const cases: [string, string, 'input' | 'textarea' | 'select'][] = [
    ['shadcn.field', 'text', 'input'],
    ['shadcn.field', 'email', 'input'],
    ['shadcn.field', 'message', 'textarea'],
    ['shadcn.input', 'default', 'input'],
    ['shadcn.native-select', 'default', 'select'],
    ['shadcn.checkbox', 'default', 'input'],
    ['shadcn.input-group', 'start', 'input'],
    ['shadcn.input-group', 'textarea', 'textarea'],
  ]
  for (const [block, look, tag] of cases) {
    const n = make(block, look)
    const role = control(n).props?.name
    for (const name of NAMES) {
      const p = set(n, 'posts', name)
      const c = control(p)
      assert.equal(c.props?.name, role, `${block} ${look} ${name}: the role is untouched`)
      assert.equal(c.props?.post, name, `${block} ${look} ${name}`)
      assert.equal(readSettings(registry, p).posts, name, `${block} ${look} ${name} reads back`)
      assert.ok(isAsInserted(registry, set(p, 'posts', '')), `${block} ${look}: clearing posts restores the node as inserted`)
      assert.deepEqual(validateSite(site(p), registry), [], `${block} ${look} ${name}`)
      const h = html(p)
      assert.match(h, new RegExp(`<${tag}[^>]*name="${name}"`), `${block} ${look} ${name} compiles to a ${tag}`)
      if (tag === 'textarea') assert.doesNotMatch(h, new RegExp(`<input[^>]*name="${name}"`), `${block} ${look} ${name}`)
      else assert.doesNotMatch(h, new RegExp(`<textarea[^>]*name="${name}"`), `${block} ${look} ${name}`)
    }
  }
})

test('the default is "as the field is named": it reads back empty, writes no post, and an empty value removes one', () => {
  for (const [block, look] of [['shadcn.field', 'message'], ['shadcn.input', 'default'], ['shadcn.input-group', 'end']]) {
    const n = make(block, look)
    assert.equal(readSettings(registry, n).posts, '', `${block} ${look}`)
    assert.equal(control(n).props?.post, undefined, `${block} ${look}`)
    assert.equal(control(set(set(n, 'posts', 'subject'), 'posts', '')).props?.post, undefined, `${block} ${look}`)
  }
})

test('a tree saved with the old props.name role still compiles to the same control and reads Posts as back as an empty value ("As the field is named")', () => {
  // The old setting wrote the role: a text field "posted as" message was a textarea named message.
  const old = make('shadcn.field', 'text')
  old.props = { ...old.props, name: 'message' }
  assert.match(html(old), /<textarea[^>]*name="message"/)
  assert.deepEqual(validateSite(site(old), registry), [])
  // Its posted name is the role it holds: reading offers the default, and no value is invented.
  assert.equal(readSettings(registry, old).posts, '')
  assert.equal(old.props?.post, undefined)
  // The new setting then leaves that role alone: still a textarea, now posting as name.
  const renamed = set(old, 'posts', 'name')
  assert.equal(renamed.props?.name, 'message')
  assert.match(html(renamed), /<textarea[^>]*name="name"/)
  assert.doesNotMatch(html(renamed), /<input[^>]*name="name"/)
})

test('the cost: a surface refuses a field given a post name (core validate/surface.ts:358), a field left as named still inserts', () => {
  const profile = { kinds: ['column', 'row', 'text', 'button', 'form', 'field'], blocks: ['shadcn.form', 'shadcn.field'], layout: 'desktop' as const, elements: 40, depth: 8 }
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  const home = { page: 'home' }
  const a = made.surface.apply([{ op: 'insertBlock', tree: home, parent: 'homeroot', index: 0, block: 'shadcn.form', look: 'signup', id: 'f1' } as never])
  assert.ok(a.ok, JSON.stringify(!a.ok && a.problems))
  const field = (id: string, settings: Record<string, string>) => ({ op: 'insertBlock', tree: home, parent: 'f1', index: 0, block: 'shadcn.field', look: 'text', id, settings }) as never
  const plain = made.surface.apply([field('f2', { label: 'Name' })])
  assert.ok(plain.ok, JSON.stringify(!plain.ok && plain.problems))
  const posted = made.surface.apply([field('f3', { posts: 'subject' })])
  assert.ok(!posted.ok)
  assert.ok(posted.problems.length > 0, 'refused')
  for (const p of posted.problems) assert.equal(p.message, "A surface does not post its fields, so a field's post name does nothing here. Remove post.", JSON.stringify(p))
  // the empty choice writes no post, so it is as safe as before
  const cleared = made.surface.apply([field('f4', { posts: '' })])
  assert.ok(cleared.ok, JSON.stringify(!cleared.ok && cleared.problems))
})
