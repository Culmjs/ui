import test from 'node:test'
import assert from 'node:assert/strict'
import { createRegistry, emptySite, insertBlock, validateSite } from '@culmjs/core'
import ui from '../src/index.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

// shadcn's Slider is a Radix range input of a 6 px track, a range and a 16 px thumb (slider.html). Core takes a `range` input since beta10 Task 1.7 (pack cea19704); the kit has no shadcn.slider yet (Wave 2 lane t1 builds it and drops this file's gap).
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

test('core takes a range input, and the kit has no slider block yet (gap range-input)', () => {
  assert.ok(!registry.blocks().some((b) => /slider|range/.test(b.id)))
  assert.deepEqual(validateSite(site('number'), registry), [])
  assert.deepEqual(validateSite(site('range'), registry), [])
})

test.todo('gap range-input: core takes a range input since beta10 1.7, but the kit ships no shadcn.slider yet (shadcn\'s 6 px track, range and 16 px thumb; Wave 2 lane t1, see SOURCE.md)')
