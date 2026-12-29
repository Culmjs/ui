// shadcn.combobox posts through a native select. That rests on core checking a form's and an island's DIRECT children only: the shape
// form > column > island > column > field. This fails when a core release refuses it, or allows the straight one (then the two columns can go).
import test from 'node:test'
import assert from 'node:assert/strict'
import { compilePage, createRegistry, emptySite, insertBlock, type Node } from '@culmjs/core'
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
