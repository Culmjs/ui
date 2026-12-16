import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const BLOCKS = ['shadcn.native-select', 'shadcn.checkbox', 'shadcn.radio-group']

const make = (block: string, id = 'c1'): Node => {
  const r = insertBlock(registry, block, 'default', id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const form = (look: string, id = 'f1'): Node => {
  const r = insertBlock(registry, 'shadcn.form', look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const siteWith = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [n]
  return site
}
const set = (root: Node, key: string, value: string | boolean) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
// contact posts name, email and message; subject is the free name
const inContact = (...n: Node[]): Node => {
  const f = form('contact')
  f.children!.splice(0, 0, ...n)
  return f
}

test('each block has one look, default, and posts as subject; select and radio carry three options', () => {
  for (const id of BLOCKS) {
    const b = registry.blocks().find((x) => x.id === id)!
    assert.deepEqual(b.looks.map((l) => l.id), ['default'], id)
    const n = make(id)
    assert.equal(n.props?.name, 'subject', id)
    assert.equal(n.props?.input, { 'shadcn.native-select': 'select', 'shadcn.checkbox': 'checkbox', 'shadcn.radio-group': 'radio' }[id], id)
  }
  for (const id of ['shadcn.native-select', 'shadcn.radio-group'])
    assert.deepEqual(make(id).props?.options, [
      { value: 'one', label: 'Option one' },
      { value: 'two', label: 'Option two' },
      { value: 'three', label: 'Option three' },
    ])
  assert.equal(make('shadcn.checkbox').props?.options, undefined)
})

test('each block inserts into the contact form and validates; it keeps the kit control style', () => {
  for (const id of BLOCKS) {
    const n = make(id)
    assert.deepEqual(validateSite(siteWith(inContact(n)), registry), [], id)
    // the select, the checkbox and the radio group have their own control style (native-select.spec.ts, checkbox.spec.ts, radio-group.spec.ts)
    assert.deepEqual(n.slot, {})
    assert.ok(isAsInserted(registry, set(n, 'label', 'Other')), id)
  }
})

test('label, required and posts apply and read back on all three; placeholder on select', () => {
  for (const id of BLOCKS) {
    let n = make(id)
    assert.equal(readSettings(registry, n).posts, '', `${id} default reads as named`)
    n = set(set(n, 'label', 'Your thing'), 'required', true)
    assert.deepEqual([n.props?.label, n.props?.required], ['Your thing', true], id)
    const s = readSettings(registry, n)
    assert.deepEqual([s.label, s.required], ['Your thing', true], id)
    for (const name of ['name', 'email', 'subject', 'message']) {
      const p = set(n, 'posts', name)
      assert.equal(p.props?.post, name)
      assert.equal(p.props?.name, 'subject', `${id} ${name}: the role stays`)
      assert.equal(readSettings(registry, p).posts, name, `${id} ${name}`)
    }
    assert.deepEqual(validateSite(siteWith(inContact(n)), registry), [], id)
  }
  const sel = set(make('shadcn.native-select'), 'placeholder', 'Pick one')
  assert.equal(sel.props?.placeholder, 'Pick one')
  assert.equal(readSettings(registry, sel).placeholder, 'Pick one')
  for (const id of ['shadcn.checkbox', 'shadcn.radio-group'])
    assert.ok(!registry.blocks().find((b) => b.id === id)!.settings!.some((s) => s.key === 'placeholder'), `${id} ignores a placeholder`)
})

test('compiled: select holds its options and placeholder, checkbox is required, radio posts its options', () => {
  const html = (n: Node) => {
    const page = compilePage(siteWith(inContact(n)), 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    return page.html
  }
  const sel = html(set(set(make('shadcn.native-select'), 'placeholder', 'Pick one'), 'label', 'Topic'))
  assert.match(sel, /<select[^>]*name="subject"/)
  assert.match(sel, /<option value="">Pick one<\/option><option value="one">Option one/)
  assert.match(html(set(make('shadcn.checkbox'), 'required', true)), /<input[^>]*name="subject"[^>]*required=""[^>]*type="checkbox"|<input[^>]*type="checkbox"[^>]*required=""/)
  assert.equal(html(make('shadcn.radio-group')).match(/type="radio"/g)?.length, 3)
})

test('Review Focus 1: a checkbox in contact validates, a second one posting subject is refused with core\'s message', () => {
  assert.deepEqual(validateSite(siteWith(inContact(make('shadcn.checkbox'))), registry), [])
  const problems = validateSite(siteWith(inContact(make('shadcn.checkbox', 'c1'), make('shadcn.checkbox', 'c2'))), registry)
  assert.ok(problems.length > 0)
  for (const p of problems)
    assert.equal(
      p.message,
      'Another field of its form also posts as "subject"; a field posts under its post name, else under email, message or subject when it has that name, and as "name" otherwise, so give this field a post name of its own.',
    )
})

test('a select shares its default posted name with a text field left as named, but a name chosen in Posts as is unique, and a tick box may not share with a select', () => {
  const text = insertBlock(registry, 'shadcn.field', 'text', 't1')
  assert.ok(text.ok)
  // contact's own name field and this one both post as name, as they always could
  assert.deepEqual(validateSite(siteWith(inContact(make('shadcn.native-select'), text.root)), registry), [])
  assert.ok(validateSite(siteWith(inContact(make('shadcn.native-select'), set(text.root, 'posts', 'subject'))), registry).length > 0)
  assert.ok(validateSite(siteWith(inContact(make('shadcn.native-select'), make('shadcn.checkbox'))), registry).length > 0)
})

test('Review Focus 4: a choice field under a page root is refused', () => {
  for (const id of BLOCKS) {
    const problems = validateSite(siteWith(make(id)), registry)
    assert.ok(problems.length > 0 && problems.every((p) => p.message.includes('A field has to be inside a form.')), id)
  }
})

test('every guide is at most 500 characters and states the tier, the form and the tick-box rule', () => {
  for (const id of BLOCKS) {
    const g = registry.blocks().find((b) => b.id === id)!.guide!
    assert.ok(g.length <= 500, `${id} ${g.length}`)
    assert.ok(/shadcn\.form/.test(g) && /site-only/.test(g) && /surface\.control/.test(g), id)
  }
  for (const id of ['shadcn.checkbox', 'shadcn.radio-group'])
    assert.ok(/one tick box or radio group per free posted name/.test(registry.blocks().find((b) => b.id === id)!.guide!), id)
})

test('the checkbox and radio guides make the block the subject of the posts-as-subject sentence', () => {
  for (const id of ['shadcn.checkbox', 'shadcn.radio-group'])
    assert.ok(/It posts as subject by default; contact uses name, email and message\./.test(registry.blocks().find((b) => b.id === id)!.guide!), id)
})

test('the select guide says it posts as subject by default, and that contact uses name, email and message', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.native-select')!.guide!
  assert.ok(/posts as subject by default/.test(g) && /contact uses name, email and message/.test(g))
})

test('the select and radio guides tell an agent to edit props.options on the node', () => {
  for (const id of ['shadcn.native-select', 'shadcn.radio-group'])
    assert.ok(registry.blocks().find((b) => b.id === id)!.guide!.includes('props.options'), id)
})

test('Tier: a surface with form and field kinds refuses each with surface.control', () => {
  const profile = { kinds: ['column', 'row', 'text', 'button', 'form', 'field'], blocks: ['shadcn.form', ...BLOCKS], layout: 'desktop' as const, elements: 40, depth: 8 }
  for (const [i, id] of BLOCKS.entries()) {
    const made = createSurface({ registry, profile, look: LOOK })
    assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
    const home = { page: 'home' }
    const a = made.surface.apply([{ op: 'insertBlock', tree: home, parent: 'homeroot', index: 0, block: 'shadcn.form', look: 'signup', id: 'f1' } as never])
    assert.ok(a.ok, JSON.stringify(!a.ok && a.problems))
    const r = made.surface.apply([{ op: 'insertBlock', tree: home, parent: 'f1', index: 0, block: id, look: 'default', id: `c${i}` } as never])
    assert.ok(!r.ok, id)
    assert.ok(r.problems.length > 0 && r.problems.every((p) => p.code === 'POLICY_VIOLATION' && p.rule === 'surface.control'), `${id}: ${JSON.stringify(r.problems)}`)
  }
})
