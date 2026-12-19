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
  nova: { legendGap: 6, titleLine: 20 / 14 }, // mb-1.5; text-sm's line wins over leading-snug in cn()
  rhea: { legendGap: 12, titleLine: 20 / 14 },
}
for (const s of STYLES)
  test(`${s}: the legend sits ${WANT[s].legendGap} px above what follows it and the title's line is ${WANT[s].titleLine}`, () => {
    assert.equal((node(s, 'shadcn.field-text', 'legend').style!.base!.margin as number[])[2], WANT[s].legendGap)
    assert.equal((node(s, 'shadcn.field-text', 'legend-label').style!.base!.margin as number[])[2], WANT[s].legendGap)
    assert.equal(node(s, 'shadcn.field-text', 'title').style!.base!.lineHeight, WANT[s].titleLine)
  })

// field-layout (and form, through errorBase) are not converted: they draw New York's legend and title in Nova and Rhea. Pinned, so the test fails when field-layout converts and the entry must go (STYLES.md, "Check before you hand over").
for (const s of ['nova', 'rhea'] as const)
  test(`${s}: field-layout still draws New York's title line (it waits for its own conversion)`, () => {
    assert.equal(byId(node(s, 'shadcn.field-layout', 'set'), 'first').style!.base!.lineHeight, WANT['new-york'].titleLine)
  })
test.todo("gap embedded-control-style (field-layout): in Nova and Rhea field-layout draws New York's title (line 1.375 where Nova's and Rhea's is 20/14) and, in Nova, New York's 12 px under a legend (Nova's is 6); form's error text is the same in every style. They wait for field-layout's conversion")
