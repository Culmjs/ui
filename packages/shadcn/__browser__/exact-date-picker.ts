import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { compilePage, createRegistry, emptySite, type Node } from '@culmjs/core'
import { gate } from '@culmjs/ui-base'
import ui from '../src/index.ts'
import { datePickerKit } from '../src/blocks/date-picker.ts'
import type { StyleName } from '../src/styles/index.ts'
import { fails, nth, refPage } from './exact-style.ts'
import { line } from './pins.ts'

// New York's demo and the ranges draw the calendar glyph, a shape with butt caps where lucide's are round (gap shape-stroke-caps): 14 px
const GLYPH: Record<string, number> = { 'new-york default': 14, 'new-york range': 14, 'nova range': 14, 'rhea range': 14, 'new-york presets': 14, 'nova presets': 14, 'rhea presets': 14 }
// the looks, in the order of gate/pages-date-picker.ts
const LOOKS = ['default', 'basic', 'dob', 'rtl', 'range', 'presets', 'time']
const find = (n: Node): Node | undefined => (n.id === 'pick' ? n : n.children?.map(find).find(Boolean))

/** Each look's trigger against the style's reference page. The panel is shadcn.calendar's month in core's popover, which their own specs gate. */
export function datePickerSuite(style: StyleName) {
  test.todo('gap date-picker-static: without the script the panel says nothing the visitor’s clock would (date-picker-behaviour.spec.ts)')
  let reference: string
  let page: string
  before(async () => {
    reference = await refPage(style, 'date-picker')
    const registry = createRegistry()
    registry.use(ui)
    const site = emptySite('Ada', ui.looks!.find((l) => l.id === 'shadcn-neutral')!)
    site.pages[0].root.style = { base: { padding: 24, gap: 24, align: 'start' } }
    site.pages[0].root.children = LOOKS.map((look, i): Node => {
      // the trigger alone: there is no panel for it to open here
      const { command: _, opens: __, ...props } = find(datePickerKit(style).looks.find((l) => l.id === look)!.tree)!.props as Record<string, unknown>
      const node = JSON.parse(JSON.stringify(find(datePickerKit(style).looks.find((l) => l.id === look)!.tree)))
      delete node.style.expanded
      return { ...node, id: `a${i}`, props, children: node.children.map((n: Node) => ({ ...n, id: `a${i}glyph` })) }
    })
    const compiled = compilePage(site, 'home', { registry, limits: { css: false } })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems.slice(0, 5)))
    page = compiled.html
  })
  for (const [i, look] of LOOKS.entries()) {
    test(`${style} date picker, ${look}: the trigger matches shadcn at rest, hovered and focused`, { timeout: 300_000 }, async (t) => {
      const cells = await gate({ reference, culm: page, selector: nth(i + 1), states: ['rest', 'hover', 'focus-visible'] })
      t.diagnostic(line(cells))
      assert.deepEqual(fails(cells, () => GLYPH[`${style} ${look}`]), [])
    })
  }
}
