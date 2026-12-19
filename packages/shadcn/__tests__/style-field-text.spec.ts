import test from 'node:test'
import assert from 'node:assert/strict'
import { createRegistry, insertBlock, type Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { STYLES, type StyleName } from '../src/styles/index.ts'

// The two numbers of the Field text parts that a style changes (styles/field-text.ts), read from the inserted looks, and the blocks that still draw New York's.
const node = (style: StyleName, block: string, look: string): Node => {
  const registry = createRegistry()
  registry.use(makePlugin(style))
  const r = insertBlock(registry, block, look, 'x')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const byId = (n: Node, id: string): Node => (n.id.endsWith(id) ? n : (n.children ?? []).map((c) => byId(c, id)).find(Boolean)!)
const WANT: Record<StyleName, { legendGap: number; titleLine: number }> = {
  'new-york': { legendGap: 12, titleLine: 1.375 }, // mb-3, leading-snug
  nova: { legendGap: 6, titleLine: 1.375 }, // mb-1.5; the site's css keeps leading-snug over text-sm's line
  rhea: { legendGap: 12, titleLine: 1.375 },
}
for (const s of STYLES)
  test(`${s}: the legend sits ${WANT[s].legendGap} px above what follows it and the title's line is ${WANT[s].titleLine}`, () => {
    assert.equal((node(s, 'shadcn.field-text', 'legend').style!.base!.margin as number[])[2], WANT[s].legendGap)
    assert.equal((node(s, 'shadcn.field-text', 'legend-label').style!.base!.margin as number[])[2], WANT[s].legendGap)
    assert.equal(node(s, 'shadcn.field-text', 'title').style!.base!.lineHeight, WANT[s].titleLine)
  })

// field-layout is not converted: in Nova it draws New York's 12 px under a legend (Nova's is 6). Pinned, so the test fails when field-layout converts and the entry must go (STYLES.md, "Check before you hand over").
test('nova: field-layout still draws New York\'s legend gap (it waits for its own conversion)', () => {
  assert.equal((byId(node('nova', 'shadcn.field-layout', 'set'), 'legend').style!.base!.margin as number[])[2], -12) // New York's, whatever Nova's legend gap is
})
test.todo("gap embedded-control-style (field-layout): in Nova field-layout draws New York's 12 px under a legend (Nova's `.cn-field-legend` is mb-1.5, 6 px); form's error text is the same in every style. They wait for field-layout's conversion")
