// shadcn.combobox posts no form value: core refuses both ways of putting one in a form. This fails when core allows either, and then the block gets its form value.
import test from 'node:test'
import assert from 'node:assert/strict'
import { compilePage, createRegistry, emptySite, insertBlock, type Node } from '@culmjs/core'
import ui from '../src/index.ts'

test('gap combobox-form-value: core refuses an island in a form, and a field in an island', () => {
  const registry = createRegistry()
  registry.use(ui)
  const block = (name: string, look: string, id: string) => {
    const r = insertBlock(registry, `shadcn.${name}`, look, id)
    assert.ok(r.ok)
    return r.root
  }
  const refused = (node: Node) => {
    const site = emptySite('A', ui.looks![0])
    site.pages[0].root.children = [node]
    const p = compilePage(site, 'home', { registry })
    return p.ok ? [] : p.problems.map((x) => x.message)
  }
  const form = block('form', 'signup', 'f1')
  form.children!.unshift(block('combobox', 'default', 'x1'))
  assert.ok(refused(form).some((m) => m.startsWith('A form cannot hold')), 'an island in a form')
  const island = block('combobox', 'default', 'x2')
  island.children!.push(block('native-select', 'default', 's1'))
  const inForm = block('form', 'signup', 'f2')
  inForm.children = [island]
  assert.ok(refused(inForm).some((m) => m.startsWith('A field cannot go inside')), 'a field in an island')
})
