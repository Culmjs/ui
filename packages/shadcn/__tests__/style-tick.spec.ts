import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { STYLES } from '../src/styles/index.ts'
import { checkboxValues, radioValues, switchValues } from '../src/styles/tick.ts'

// The tick controls (checkbox, radio group, switch) in every style: `disabled` and `checked` are the field's props, `invalid` is a `switch` setting written as a `choose` (a choose reads its key back as a string, so
// readSettings cannot tell on from off: style-settings.spec.ts skips it), so this test reads the node: turning it on changes the style, and turning it off puts back exactly what was there.
const tidy = (n: Node) => Object.fromEntries(Object.entries(n.style ?? {}).filter(([, layer]) => !(layer && typeof layer === 'object' && !Array.isArray(layer) && Object.keys(layer).length === 0)))
const BLOCKS = ['shadcn.checkbox', 'shadcn.radio-group', 'shadcn.switch'] as const

for (const style of STYLES) {
  const registry = createRegistry()
  registry.use(makePlugin(style))
  const insert = (block: string) => {
    const r = insertBlock(registry, block, 'default', 'x')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    return r.root as Node
  }
  const set = (n: Node, key: string, value: boolean | string) => {
    const s = applySetting(registry, n, key, value)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    return s.root as Node
  }
  for (const block of BLOCKS) {
    test(`${style} ${block}: invalid on changes the style and off puts it back, and disabled writes the prop only`, () => {
      const n = insert(block)
      const on = set(n, 'invalid', true)
      assert.notDeepEqual(tidy(on), tidy(n), 'invalid on writes nothing')
      assert.deepEqual(tidy(set(on, 'invalid', false)), tidy(n))
      const d = set(n, 'disabled', true)
      assert.deepEqual(tidy(d), tidy(n), 'disabled leaves the style as it is: the 50% opacity is the look\'s own disabled layer')
      assert.equal(d.props!.disabled, true)
      assert.equal(n.style!.disabled!.opacity, 0.5)
    })
  }
  test(`${style} shadcn.switch: size and invalid write different keys of the track, so each undoes alone`, () => {
    const n = insert('shadcn.switch')
    const both = set(set(n, 'size', 'sm'), 'invalid', true)
    const small = set(n, 'size', 'sm')
    assert.deepEqual(tidy(set(both, 'invalid', false)), tidy(small))
    assert.deepEqual(tidy(set(both, 'size', 'default')), tidy(set(n, 'invalid', true)))
  })
}

// What the table says, read from the trees: where the invalid ring sits and what the dark layer holds.
test('invalid: new-york draws the ring only on focus; nova and rhea draw it at rest, with the border /50 and the ring /40 in dark', () => {
  for (const style of STYLES) {
    const registry = createRegistry()
    registry.use(makePlugin(style))
    for (const [block, v] of [['shadcn.checkbox', checkboxValues[style]], ['shadcn.radio-group', radioValues[style]], ['shadcn.switch', switchValues[style]]] as const) {
      const r = insertBlock(registry, block, 'default', 'x')
      assert.ok(r.ok)
      const on = (applySetting(registry, r.root as Node, 'invalid', true) as { root: Node }).root.style!
      const label = `${style} ${block}`
      assert.equal(Array.isArray(on.base?.shadow) && on.base.shadow.length > 0, v.invalidRing === 'rest', `${label}: the ring at rest`)
      assert.ok(Array.isArray(on.focus?.shadow), `${label}: the ring on focus`)
      assert.equal(on.dark !== undefined && 'input' in on.dark, v.invalidDark, `${label}: the dark border and ring`)
    }
  }
})

test('every tick control compiles in every style (a drawn control: appearance none)', () => {
  for (const style of STYLES) {
    const plugin = makePlugin(style)
    const registry = createRegistry()
    registry.use(plugin)
    const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
    const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
    assert.ok(f.ok)
    f.root.children = ['shadcn.checkbox', 'shadcn.radio-group', 'shadcn.switch', 'shadcn.slider'].map((b, i) => {
      const r = insertBlock(registry, b, 'default', `t${i}`)
      assert.ok(r.ok, `${style} ${b}`)
      return { ...r.root, props: { ...r.root.props, post: `p${i}` } } as Node
    })
    site.pages[0].root.children = [f.root]
    const page = compilePage(site, 'home', { registry })
    assert.ok(page.ok, `${style}: ${page.ok ? '' : JSON.stringify(page.problems)}`)
    assert.equal(page.html.match(/<input/g)!.length >= 5, true)
    assert.ok((page.css.match(/appearance:none/g) ?? []).length >= 4, style)
  }
})
