import test from 'node:test'
import assert from 'node:assert/strict'
import { createRegistry, emptySite, insertBlock, validateSite, type Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { STYLES } from '../src/styles/index.ts'
import { LOOK } from './fixture.ts'

// an owner drops a block into any container: core refuses a root slot (grow, align) its parent does not take
// core's own two refusals, by name, so a new one is seen: these need a form round them, and these have no room under a section (12 levels)
const IN_A_FORM = ['checkbox default', 'field text', 'field email', 'field message', 'input default', 'input-group start', 'input-group end', 'input-group icon', 'input-group block-start', 'input-group block-end', 'input-group textarea', 'radio-group default', 'native-select default', 'slider default', 'switch default', 'textarea default', 'input-otp default', 'input-otp digits', 'input-otp separator', 'input-otp pattern', 'input-otp disabled', 'input-otp controlled', 'input-otp invalid', 'input-otp four-digits', 'input-otp alphanumeric', 'input-otp rtl', 'combobox form'].map((n) => `shadcn.${n}`)
const NO_SECTION = ['03', '04', '05', '06', '07', '08', '14', '10', '09', '16'].map((n) => `shadcn.sidebar-${n} default`).concat('shadcn.sidebar-07 tooltips')

test('every look of every block, in every style, validates as the child of a box, a column, a row and a grid', () => {
  const hold = (id: string, kind: string, children: Node[]) => ({ id, kind, name: id, slot: {}, children }) as Node
  const fails: string[] = []
  const form = new Set<string>()
  const deep = new Set<string>()
  for (const style of STYLES) {
    const plugin = makePlugin(style)
    const registry = createRegistry()
    registry.use(plugin)
    for (const def of plugin.blocks!) for (const look of def.looks) {
      const r = insertBlock(registry, def.id, look.id, 'x')
      assert.ok(r.ok, `${style} ${def.id} ${look.id}`)
      for (const parent of ['box', 'column', 'row', 'grid']) {
        const problems = (wrap: (p: Node) => Node) => {
          const site = emptySite('Ada', LOOK)
          site.pages[0]!.root.children = [wrap(hold('parent', parent, [r.root]))]
          return validateSite(site, registry)
        }
        let found = problems((p) => hold('section', 'column', [p]))
        const name = `${def.id} ${look.id}`
        if (IN_A_FORM.includes(name) && found[0]?.message.includes('inside a form')) {
          form.add(name)
          found = problems((p) => hold('section', 'column', [hold('form', 'form', [p])]))
        }
        if (NO_SECTION.includes(name) && found[0]?.message.includes('nested more than')) {
          deep.add(name)
          found = problems((p) => p)
        }
        if (found.length) fails.push(`${style} ${def.id} ${look.id} in ${parent}: ${found[0]!.message}`)
      }
    }
  }
  assert.deepEqual(fails, [])
  // and no name on a list that no longer needs it
  assert.deepEqual([[...form].sort(), [...deep].sort()], [[...IN_A_FORM].sort(), [...NO_SECTION].sort()])
})
