import test from 'node:test'
import assert from 'node:assert/strict'
import { createRegistry, emptySite, insertBlock, validateSite } from '@culmjs/core'
import ui from '../src/index.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

// shadcn's Slider is a Radix range input of a 6 px track, a range and a 16 px thumb (slider.html). Core's field takes no `range` input, so the kit has no shadcn.slider: a number field is a different control (a typed box with spinner arrows, no track or thumb), not a nearer slider.
function site(input: string) {
  const s = emptySite('Ada', look)
  const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
  const i = insertBlock(registry, 'shadcn.input', 'default', 'in1')
  assert.ok(f.ok && i.ok)
  i.root.props = { ...i.root.props, input }
  f.root.children = [i.root]
  s.pages[0].root.children = [f.root]
  return s
}

test('the kit has no slider block, because core refuses a range input (gap range-input)', () => {
  assert.ok(!registry.blocks().some((b) => /slider|range/.test(b.id)))
  assert.deepEqual(validateSite(site('number'), registry), [])
  const problems = validateSite(site('range'), registry)
  assert.equal(problems.length, 1)
  assert.match(JSON.stringify(problems[0]), /not one of the choices/)
})

test.todo('gap range-input: core\'s field input types have no range, so there is no slider: a number field is a typed box with spinner arrows, not shadcn\'s 6 px track, range and 16 px thumb, so the kit ships no shadcn.slider (see SOURCE.md)')
