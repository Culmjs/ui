import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, createRegistry, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { STYLES } from '../src/styles/index.ts'
import { textControlValues } from '../src/styles/text-control.ts'

// The text controls' own settings, in every style. `disabled` and `invalid` are `switch` settings written as a `choose` (a choose reads its key back as a string, so readSettings cannot tell on from off:
// style-settings.spec.ts skips them), so this test reads the node instead: turning one on changes the style, and turning it off puts back exactly what was there (the fill a style's disabled setting
// replaced, the border and ring an invalid one replaced). A style that writes a layer on `true` and does not restore it on `false` fails here.
/** The style without an empty layer: core leaves `dark: {}` behind when the last property of a layer is removed, which draws nothing. */
const tidy = (n: Node) => Object.fromEntries(Object.entries(n.style ?? {}).filter(([, layer]) => !(layer && typeof layer === 'object' && !Array.isArray(layer) && Object.keys(layer).length === 0)))
const CASES: [block: string, look: string][] = [
  ['shadcn.input', 'default'],
  ['shadcn.textarea', 'default'],
  ['shadcn.native-select', 'default'],
  ['shadcn.field', 'text'],
  ['shadcn.field', 'message'],
]
for (const style of STYLES) {
  const registry = createRegistry()
  registry.use(makePlugin(style))
  for (const [block, look] of CASES)
    for (const key of ['disabled', 'invalid'])
      test(`${style} ${block} ${look}: ${key} on changes the style and off puts it back`, () => {
        const r = insertBlock(registry, block, look, 'x')
        assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
        const on = applySetting(registry, r.root as Node, key, true)
        assert.ok(on.ok)
        assert.notDeepEqual(tidy(on.root as Node), tidy(r.root as Node), `${key} on writes nothing`)
        const off = applySetting(registry, on.root as Node, key, false)
        assert.ok(off.ok)
        assert.deepEqual(tidy(off.root as Node), tidy(r.root as Node))
        // the two together, then one off: the other stays
        const both = applySetting(registry, on.root as Node, key === 'disabled' ? 'invalid' : 'disabled', true)
        assert.ok(both.ok)
        const back = applySetting(registry, both.root as Node, key, false)
        assert.ok(back.ok)
        const other = applySetting(registry, r.root as Node, key === 'disabled' ? 'invalid' : 'disabled', true)
        assert.ok(other.ok)
        assert.deepEqual(tidy(back.root as Node), tidy(other.root as Node), `${key} off leaves the other setting as it was`)
      })
}

// What the style's table says, read from the trees: where the invalid ring sits and what a disabled control's fill is.
const styleOf = (style: (typeof STYLES)[number], block: string, look: string, key: string): NonNullable<Node['style']> => {
  const registry = createRegistry()
  registry.use(makePlugin(style))
  const r = insertBlock(registry, block, look, 'x')
  assert.ok(r.ok)
  const on = applySetting(registry, r.root as Node, key, true)
  assert.ok(on.ok)
  return (on.root as Node).style!
}
test('invalid: new-york draws its ring only on focus; nova and rhea draw it at rest, and in dark the ring is /40 and the border /50', () => {
  assert.deepEqual(styleOf('new-york', 'shadcn.input', 'default', 'invalid').base?.shadow, { style: 'shadcn-shadow-xs' }) // only the control's own shadow at rest
  for (const s of ['nova', 'rhea'] as const) {
    const st = styleOf(s, 'shadcn.input', 'default', 'invalid')
    assert.ok(Array.isArray(st.base?.shadow), `${s}: the ring at rest`)
    assert.equal(st.dark?.borderColor, '#ff646780')
    assert.deepEqual((st.dark?.shadow as { color: string }[])[0].color, '#ff646766')
  }
})
test('disabled: nova fills an input and a textarea input/50 (dark input/80) and a select not; rhea has no fill; new-york only fades', () => {
  const fill = (s: (typeof STYLES)[number], block: string) => styleOf(s, block, block === 'shadcn.field' ? 'text' : 'default', 'disabled')
  assert.deepEqual(fill('new-york', 'shadcn.input').base?.bg, '#00000000') // the control's own fill, not replaced
  assert.deepEqual(fill('new-york', 'shadcn.input').dark?.bg, { style: 'shadcn-input-30' })
  for (const b of ['shadcn.input', 'shadcn.textarea', 'shadcn.field']) {
    assert.deepEqual(fill('nova', b).base?.bg, { style: 'shadcn-input-50' }, b)
    assert.deepEqual(fill('nova', b).dark?.bg, { style: 'shadcn-input-80' }, b)
  }
  assert.deepEqual(fill('nova', 'shadcn.native-select').base?.bg, '#00000000')
  assert.deepEqual(fill('rhea', 'shadcn.input').base?.bg, { style: 'shadcn-input-50' }) // rhea's own fill, unchanged
  assert.equal(fill('rhea', 'shadcn.input').base?.opacity, 0.5)
})

// Blocks that draw a text control of their own and do not take the style's: form and dialog build their fields from New York's `fieldTree`. In Nova and Rhea their controls are New York's (36 px, 12 px side padding). input-group draws its own input from a hand-copied string: not pinned here (a field node of another height), named in the gap.
// The set is pinned: a block that gains the style's control must leave it, and a new block that embeds a control in New York's must be named here. They wait for the form family's own conversion.
const EMBED_NEW_YORK_CONTROL = ['shadcn.dialog', 'shadcn.form']
const fieldHeights = (n: Node): number[] => [...(n.kind === 'field' && n.style?.base?.minHeight ? [(n.style.base.minHeight as { n: number }).n] : []), ...(n.children ?? []).flatMap(fieldHeights)]
for (const style of STYLES.filter((s) => s !== 'new-york')) {
  test(`${style}: the blocks that draw a text control of New York's (36 px) are the pinned ones`, () => {
    const registry = createRegistry()
    registry.use(makePlugin(style))
    const own = (makePlugin(style).blocks ?? []).find((b) => b.id === 'shadcn.input')!.looks[0].tree.style!.base!.minHeight as { n: number }
    const embedding = (makePlugin(style).blocks ?? [])
      .filter((b) => b.looks.some((l) => fieldHeights(l.tree).some((h) => h !== own.n && h === 36)))
      .map((b) => b.id)
    assert.deepEqual(embedding.sort(), EMBED_NEW_YORK_CONTROL, `${style}: own input is ${own.n} px`)
  })
}
// input-group is a hand-copied New York group box (border input, radius 8, shadow-xs): fieldHeights cannot see it. Pinned by its corner: when input-group converts and takes the style's radius, this fails until it leaves the list.
const EMBED_NEW_YORK_GROUP = ['shadcn.input-group']
for (const style of STYLES.filter((s) => s !== 'new-york'))
  test(`${style}: ${EMBED_NEW_YORK_GROUP.join(', ')} still draws New York's corner (${textControlValues['new-york'].radius}), not the style's (${textControlValues[style].radius}): leave the list when it is converted`, () => {
    for (const id of EMBED_NEW_YORK_GROUP) {
      const block = (makePlugin(style).blocks ?? []).find((b) => b.id === id)!
      for (const l of block.looks) assert.equal(l.tree.style?.base?.radius, textControlValues['new-york'].radius, `${id} ${l.id}`)
    }
    assert.notEqual(textControlValues[style].radius, textControlValues['new-york'].radius)
  })
test.todo(`gap embedded-control-style: in Nova and Rhea 3 blocks draw New York's text control (${EMBED_NEW_YORK_CONTROL.map((b) => b.replace('shadcn.', '')).join(', ')}, input-group): form and dialog build fields from field.ts's New York fieldTree (pinned above); input-group has its own hand-copied input (not detected by the test); they wait for the form family's conversion, then each takes fieldKit(style).fieldTree`)
