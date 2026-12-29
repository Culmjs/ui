import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, validateSite, walk } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { itemsOf, selectTree } from '../src/blocks/select.ts'
import { STYLES } from '../src/styles/index.ts'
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

// What `scripts/gallery.mts` places (every look, every option, switches both ways, "Sample <key>" in each text setting), so a refusal shows here and not after a full build; and as deep as a site puts it: page > section > box > form (a section is a column to core, which allows 12 levels).
test('every look and setting value compiles in a form in a box in a section', () => {
  const block = registry.block('shadcn.select')!
  const settings = (block as unknown as { settings: { key: string; type: string; options?: { value: string }[] }[] }).settings
  const cases: [string, unknown][][] = [[], ...settings.flatMap((s): [string, unknown][][] => (s.type === 'select' ? s.options!.filter((o) => o.value !== '').map((o) => [[s.key, o.value]]) : s.type === 'switch' ? [[[s.key, true]], [[s.key, false]]] : [[[s.key, `Sample ${s.key}`]]]))]
  const fails: string[] = []
  for (const look of block.looks) for (const name of [[], [['name', 'fruit']] as [string, unknown][]]) for (const c of cases) {
    let root = make(look.id)
    let refused = false // a text the setting itself refuses ("Sample width") is not placed
    for (const [k, v] of [...name, ...c]) {
      const r = applySetting(registry, root, k, v as string)
      if (r.ok) root = r.root
      else refused = true
      assert.ok(r.ok || String(v).startsWith('Sample '), `${look.id} ${k}=${v}`)
    }
    if (refused) continue
    const site = emptySite('Ada', LOOK)
    const hold = (kind: string, children: unknown[], props?: unknown) => ({ id: `h${kind}`, kind, name: kind, slot: {}, ...(props ? { props } : {}), children }) as unknown as Node
    site.pages[0].root.children = [{ ...hold('column', [hold('box', [hold('form', [hold('column', [root])], { formId: 'order' })])]), id: 'section', name: 'Section' } as Node]
    const problems = validateSite(site, registry)
    const out = problems.length ? undefined : compilePage(site, 'home', { registry })
    if (!out?.ok) fails.push(`${look.id} ${JSON.stringify([...name, ...c])}: ${JSON.stringify(problems.length ? problems[0] : (out as { problems: unknown[] }).problems[0])}`)
  }
  assert.deepEqual(fails, [])
})

test('the name setting takes what an owner types: the post name keeps its letters and digits', () => {
  const post = (name: string) => (node(set(make(), 'name', name), 'field')!.props as { post: string }).post
  assert.deepEqual(['fruit', 'Sample name', '2nd choice', 'my-fruit_2', 'اسم', 'constructor', 'a'.repeat(40)].map(post), ['fruit', 'samplename', 'ndchoice', 'myfruit2', 'subject', 'subject', 'a'.repeat(32)])
})

test('~~a line struck whole~~ is a disabled item; a half or a middle ~~ is words; a made-up value is never one already taken', () => {
  assert.deepEqual(itemsOf('~~Grapes~~\n~~b = Banana~~\n~~Kiwi\nA ~~ B\n~~a~~ and ~~b~~').map((r) => [r.label, r.value, !!r.off]), [['Grapes', 'grapes', true], ['Banana', 'b', true], ['~~Kiwi', 'kiwi', false], ['A ~~ B', 'a-b', false], ['~~a~~ and ~~b~~', 'a-and-b', false]])
  const values = itemsOf('Size 3\nSize\nSize').map((r) => r.value)
  assert.equal(new Set(values).size, 3, values.join())
})

test('a struck item is not posted and cannot be the chosen one; its group keeps its heading', () => {
  let root = set(set(set(set(make(), 'name', 'fruit'), 'required', true), 'items', '# Gone\n~~Grapes~~\n# Here\nApple'), 'value', 'grapes')
  const props = node(root, 'field')!.props as { options: { value: string }[]; value?: string; required?: boolean }
  assert.deepEqual([props.options.map((o) => o.value), props.value, props.required], [['apple'], undefined, true])
  assert.match(JSON.stringify(root), /Gone/)
  compiled(root, true)
})

test('"default" and "aligned" are an owner’s words in every setting but size and position', () => {
  const root = set(set(set(make(), 'label', 'default'), 'items', 'aligned\ndefault'), 'value', 'aligned')
  assert.deepEqual([(root.props!.settings as Record<string, unknown>).label, (root.props!.settings as Record<string, unknown>).value], ['default', 'aligned'])
  assert.equal((set(set(root, 'size', 'default'), 'position', 'aligned').props!.settings as Record<string, unknown>).size, undefined)
})

test('each option of the native select has the value and the words of one item, in every style', () => {
  for (const style of STYLES) {
    const root = selectTree(style, { name: 'fruit', items: '# A\nbb = Banana\n~~Kiwi~~\nApple', placeholder: 'Pick', width: 200 })
    assert.deepEqual((nodes(root).find((n) => n.id === 'field')!.props as { options: unknown[] }).options, [{ value: 'bb', label: 'Banana', group: 'A' }, { value: 'apple', label: 'Apple', group: 'A' }], style)
  }
})

test('every look stands in a plain box in a column section', () => {
  for (const look of registry.block('shadcn.select')!.looks) {
    const site = emptySite('Ada', LOOK)
    site.pages[0].root.children = [{ id: 'sec', kind: 'column', name: 'Section', slot: {}, children: [{ id: 'bx', kind: 'box', name: 'Box', slot: {}, children: [make(look.id)] }] }]
    assert.deepEqual(validateSite(site, registry), [], look.id)
  }
})
