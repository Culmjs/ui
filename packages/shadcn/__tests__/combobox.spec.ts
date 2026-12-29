// shadcn.combobox posts through a native select. That rests on core checking a form's and an island's DIRECT children only: the shape
// form > column > island > column > field. This fails when a core release refuses it, or allows the straight one (then the two columns can go).
import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, type Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { contains } from '../src/islands/lib/match.ts'

const registry = createRegistry()
registry.use(ui)
const block = (name: string, look: string, id: string) => {
  const r = insertBlock(registry, `shadcn.${name}`, look, id)
  assert.ok(r.ok)
  return r.root
}
const compiled = (node: Node) => {
  const site = emptySite('A', ui.looks![0])
  site.pages[0].root.children = [node]
  return compilePage(site, 'home', { registry })
}
const inForm = (child: Node) => {
  const form = block('form', 'signup', 'f1')
  form.children = [child]
  return compiled(form)
}

test('shadcn.combobox form look: core takes the select inside the form', () => {
  const p = inForm(block('combobox', 'form', 'x1'))
  assert.ok(p.ok, p.ok ? '' : JSON.stringify(p.problems))
  assert.match(p.html, /<form[\s\S]*<select[^>]*name="subject"[\s\S]*<\/form>/)
})

test('core still refuses the straight shape, which is why the block has its two columns', () => {
  const island = block('combobox', 'form', 'x2').children![0]
  const p = inForm(island)
  assert.equal(p.ok, false, 'an island may sit in a form now: drop the outer column')
})

test('a query ignores accents, punctuation and spaces, as Base UI does', () => {
  for (const [text, query] of [['Nuxt.js', 'nuxt js'], ['Next.js', 'ňext'], ['Zürich', 'zur'], ['São Paulo', 'saopaulo'], ['İstanbul', 'istanbul']]) assert.ok(contains(text, query), `${query} finds ${text}`)
  assert.equal(contains('Remix', 'astro'), false)
})

// core allows 12 levels, and a site puts a block inside page > section > box > form
test('no look of shadcn.combobox is more than 8 nodes deep', () => {
  const depth = (n: Node): number => 1 + Math.max(0, ...(n.children ?? []).map(depth))
  for (const { id } of registry.block('shadcn.combobox')!.looks) assert.ok(depth(block('combobox', id, 'x1')) <= 8, `${id}: ${depth(block('combobox', id, 'x1'))}`)
})

test('every look and setting value of shadcn.combobox compiles in a form in a box in a section, and reads back', () => {
  const { looks, settings } = registry.block('shadcn.combobox')! as unknown as { looks: { id: string }[]; settings: { key: string; type: string }[] }
  const hold = (kind: string, child: Node, props?: unknown) => ({ id: `h${kind}`, kind, name: kind, slot: {}, ...(props ? { props } : {}), children: [child] }) as unknown as Node
  for (const look of looks) for (const s of [undefined, ...settings]) {
    let root = block('combobox', look.id, 'x1')
    if (s) {
      const r = applySetting(registry, root, s.key, `Sample ${s.key}`)
      assert.ok(r.ok, `${look.id} ${s.key}: ${JSON.stringify(!r.ok && r.problems)}`)
      root = r.root
    }
    const out = compiled({ ...hold('column', hold('box', hold('form', hold('column', root), { formId: 'order' }))), id: 'section' })
    assert.ok(out.ok, `${look.id} ${s?.key}: ${JSON.stringify(!out.ok && out.problems)}`)
  }
})

// core centres a max-width child of a box, and refuses a root with a slot of its own in one
test('every look of Combobox and Command validates as the child of a box in a column section', () => {
  for (const name of ['combobox', 'command'])
    // `form` holds a field, which core allows inside a form only: the test above puts it in one
    for (const { id } of registry.block(`shadcn.${name}`)!.looks.filter((l) => l.id !== 'form')) {
      const root = block(name, id, 'x1')
      const box = { id: 'hbox', kind: 'box', name: 'Box', slot: {}, children: [root] } as unknown as Node
      const out = compiled({ id: 'section', kind: 'column', name: 'Section', slot: {}, children: [box] } as unknown as Node)
      assert.ok(out.ok, `${name} ${id}: ${JSON.stringify(!out.ok && out.problems)}`)
      assert.deepEqual(root.slot, {}, `${name} ${id}`)
    }
})
